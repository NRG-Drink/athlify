using Athlify.Model.Auth;
using Athlify.Model.Database;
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
        [FromServices] AthlifyDbContext db)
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
                    .FirstOrDefaultAsync(u => u.Username == input.Username);

                var verification = hashService.VerifyPassword(input.Password, dbUser?.PasswordHash);
                if (verification == PasswordVerificationResult.Failed)
                {
                    return Results.Unauthorized();
                }

                signIn.Succeed();
                var storedHash = dbUser!.PasswordHash;
                if (verification == PasswordVerificationResult.SuccessRehashNeeded)
                {
                    storedHash = await passwordUpgrade.TryUpgradeAsync(db, dbUser, input.Password, httpContext.RequestAborted)
                        ?? storedHash;
                }

                var refreshToken = await tokenService.TryGenerateRefreshTokenAsync(dbUser, ipAddress, storedHash);
                if (refreshToken is not null)
                {
                    cookieService.SetRefreshTokenCookie(httpContext, refreshToken);
                    return Results.Ok(tokenService.GenerateAccessToken(dbUser));
                }
            }

            return Results.Unauthorized();
        }
        catch (Exception)
        {
            signIn.Abandon();
            var error = new Exception("An error occurred while processing the request.");
            return Results.InternalServerError(error);
        }
    }

    public async Task<IResult> RefreshAsync(
        HttpContext httpContext,
        [FromServices] TokenService tokenService,
        [FromServices] CookieService cookieService)
    {
        try
        {
            var (rotatedRefreshToken, user) = await tokenService.RotateRefreshTokenOrThrow(httpContext);
            var accessToken = tokenService.GenerateAccessToken(user);

            cookieService.SetRefreshTokenCookie(httpContext, rotatedRefreshToken);

            return Results.Ok(accessToken);
        }
        catch (UnauthorizedAccessException)
        {
            return Results.Unauthorized();
        }
        catch (Exception)
        {
            var error = new Exception("An error occurred while processing the request.");
            return Results.InternalServerError(error);
        }
    }

    public async Task<IResult> LogoutAsync(
        HttpContext httpContext,
        [FromServices] TokenService tokenService,
        [FromServices] CookieService cookieService,
        [FromServices] IpService ipService,
        [FromServices] IHashService hashService,
        [FromServices] AthlifyDbContext db)
    {
        try
        {
            var refreshToken = cookieService.GetRefreshTokenCookie(httpContext);
            if (refreshToken is not null)
            {
                var ip = ipService.GetIpAddress(httpContext);
                var oldTokenHash = hashService.HashToken(refreshToken);
                var stored = await db.RefreshTokens.FirstOrDefaultAsync(t => t.TokenHash == oldTokenHash);
                if (stored is not null)
                {
                    await tokenService.RevokeTokenFamily(stored.FamilyId, ip, RefreshToken.RevokeReason.Logout);
                }
            }

            cookieService.DeleteRefreshTokenCookie(httpContext);

            return Results.Ok();
        }
        catch (UnauthorizedAccessException)
        {
            return Results.Unauthorized();
        }
        catch (Exception)
        {
            var error = new Exception("An error occurred while processing the request.");
            return Results.InternalServerError(error);
        }
    }
}
