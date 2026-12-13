using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Athlify.Model.Database;

namespace Athlify.Api.Domain.Auth;

public class EndpointLogin
{
    /// <summary>A second attempt covers a hash that another login upgraded while this one was verifying it.</summary>
    private const int MaxAttempts = 2;

    public async Task<IResult> HandleLogin(
        LoginInput input,
        HttpContext httpContext,
        [Service] ITokenService tokenService,
        [Service] ICookieService cookieService,
        [Service] IIpService ipService,
        [Service] IHashService hashService,
        [Service] PasswordUpgrade passwordUpgrade,
        [Service] SignInLimiter signInLimiter,
        [Service] AthlifyDbContext db)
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
}
