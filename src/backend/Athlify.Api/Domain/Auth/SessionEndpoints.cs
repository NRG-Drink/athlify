using Athlify.Model.Auth;
using Athlify.Model.Database;
using Athlify.Model.Users;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Auth;

/// <summary>Sign-in session: login, access token refresh and logout.</summary>
public sealed class SessionEndpoints
{
    /// <summary>Retries once when another login upgraded the hash meanwhile.</summary>
    private const int MaxAttempts = 2;

    public async Task<IResult> LoginAsync(
        [FromBody] LoginInput input,
        HttpContext httpContext,
        [FromServices] TokenService tokenService,
        [FromServices] CookieService cookieService,
        [FromServices] IpService ipService,
        [FromServices] IHashService hashService,
        [FromServices] PasswordUpgrade passwordUpgrade,
        [FromServices] SignInLimiter signInLimiter,
        [FromServices] AthlifyDbContext db,
        [FromServices] ILogger<SessionEndpoints> logger,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(input.Username) || string.IsNullOrWhiteSpace(input.Password))
        {
            return Results.Unauthorized();
        }

        var rateLimitKey = ipService.ToRateLimitKey(httpContext);
        var signIn = signInLimiter.ReserveAttempt(rateLimitKey, input.Username);
        if (!signIn.IsAllowed)
        {
            httpContext.Response.Headers.RetryAfter = signIn.RetryAfterHeader;
            return Results.StatusCode(StatusCodes.Status429TooManyRequests);
        }

        try
        {
            var ipAddress = ipService.GetIpAddress(httpContext);
            for (var attempt = 1; attempt <= MaxAttempts; attempt++)
            {
                var dbUser = await db.Users
                    .IgnoreQueryFilters([AthlifyDbContext.OwnerFilter])
                    .AsNoTracking()
                    .FirstOrDefaultAsync(u => u.Username == input.Username, cancellationToken);

                var verification = hashService.VerifyPassword(input.Password, dbUser?.PasswordHash);
                if (verification == PasswordVerificationResult.Failed)
                {
                    LogFailedSignIn(logger, dbUser, ipAddress);
                    return Results.Unauthorized();
                }

                signIn.Succeed();
                var storedHash = dbUser!.PasswordHash;
                if (verification == PasswordVerificationResult.SuccessRehashNeeded)
                {
                    storedHash = await passwordUpgrade.TryUpgradeAsync(db, dbUser, input.Password, cancellationToken)
                        ?? storedHash;
                }

                var refreshToken = await tokenService.TryGenerateRefreshTokenAsync(dbUser, ipAddress, storedHash, cancellationToken);
                if (refreshToken is not null)
                {
                    cookieService.SetRefreshTokenCookie(httpContext, refreshToken);
                    cookieService.SetImageCookie(httpContext, tokenService.GenerateImageToken(dbUser));
                    logger.SignedIn(dbUser.Id);
                    return Results.Ok(tokenService.GenerateAccessToken(dbUser));
                }
            }

            return Results.Unauthorized();
        }
        catch
        {
            signIn.Abandon();
            throw;
        }
    }

    public async Task<IResult> RefreshAsync(
        HttpContext httpContext,
        [FromServices] TokenService tokenService,
        [FromServices] CookieService cookieService,
        CancellationToken cancellationToken)
    {
        var session = await tokenService.RotateRefreshTokenAsync(httpContext, cancellationToken);
        if (session is null)
        {
            return Results.Unauthorized();
        }

        cookieService.SetRefreshTokenCookie(httpContext, session.RefreshToken);
        cookieService.SetImageCookie(httpContext, tokenService.GenerateImageToken(session.User));
        return Results.Ok(tokenService.GenerateAccessToken(session.User));
    }

    public async Task<IResult> LogoutAsync(
        HttpContext httpContext,
        [FromServices] TokenService tokenService,
        [FromServices] CookieService cookieService,
        [FromServices] IpService ipService,
        [FromServices] IHashService hashService,
        [FromServices] AthlifyDbContext db,
        [FromServices] ILogger<SessionEndpoints> logger,
        CancellationToken cancellationToken)
    {
        var refreshToken = cookieService.GetRefreshTokenCookie(httpContext);
        if (refreshToken is not null)
        {
            var tokenHash = hashService.HashToken(refreshToken);
            var stored = await db.RefreshTokens.FirstOrDefaultAsync(t => t.TokenHash == tokenHash, cancellationToken);
            if (stored is not null)
            {
                var ip = ipService.GetIpAddress(httpContext);
                await tokenService.RevokeTokenFamilyAsync(stored.FamilyId, ip, RefreshToken.RevokeReason.Logout, cancellationToken);
                logger.SignedOut(stored.UserId, stored.FamilyId);
            }
        }

        cookieService.DeleteRefreshTokenCookie(httpContext);
        cookieService.DeleteImageCookie(httpContext);
        return Results.Ok();
    }

    private static void LogFailedSignIn(ILogger logger, User? user, string clientAddress)
    {
        if (user is null)
        {
            logger.SignInFailedForUnknownUser(clientAddress);
        }
        else
        {
            logger.SignInFailed(user.Id, clientAddress);
        }
    }
}
