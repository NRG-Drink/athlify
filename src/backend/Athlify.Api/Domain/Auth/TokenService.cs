using Athlify.Api.Domain.Common;
using Athlify.Model.Auth;
using Athlify.Model.Database;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Linq.Expressions;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;

namespace Athlify.Api.Domain.Auth;

public sealed class TokenService(
    IOptions<JwtOptions> jwtOptions,
    CookieService cookieService,
    IpService ipService,
    IHashService hashService,
    AthlifyDbContext db,
    ILogger<TokenService> logger)
{
    public TokenResponse GenerateAccessToken(User dbUser)
        => GenerateToken(dbUser, jwtOptions.Value.Audience);

    public TokenResponse GenerateImageToken(User dbUser)
        => GenerateToken(dbUser, jwtOptions.Value.ImageAudience);

    private TokenResponse GenerateToken(User dbUser, string audience)
    {
        var expiresAt = DateTimeOffset.UtcNow.AddMinutes(jwtOptions.Value.LifetimeMinutes);
        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, dbUser.Id.ToString()),
            new Claim(ClaimTypes.Name, dbUser.Username),
            new Claim(ClaimTypes.Role, dbUser.Role.ToName()),
        };

        var securityKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtOptions.Value.SigningKey));
        var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);
        var jwt = new JwtSecurityToken(
            jwtOptions.Value.Issuer,
            audience,
            claims,
            expires: expiresAt.UtcDateTime,
            signingCredentials: credentials);
        var accessToken = new JwtSecurityTokenHandler().WriteToken(jwt);

        return new TokenResponse(accessToken, expiresAt);
    }

    public async Task<TokenResponse?> TryGenerateRefreshTokenAsync(
        User user,
        string ip,
        string? passwordHash,
        CancellationToken cancellationToken)
    {
        var strategy = db.Database.CreateExecutionStrategy();
        return await strategy.ExecuteAsync<TokenResponse?>(async () =>
        {
            db.ChangeTracker.Clear();
            await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
            var lockedUsers = await LockUserRowsAsync(u => u.Id == user.Id && u.PasswordHash == passwordHash, cancellationToken);
            if (lockedUsers == 0)
            {
                return null;
            }

            var (rawToken, refreshToken) = GetRefreshToken(user.Id, ip);
            await db.RefreshTokens.AddAsync(refreshToken, cancellationToken);
            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return new TokenResponse(rawToken, refreshToken.ExpiresAt);
        });
    }

    private (string RawToken, RefreshToken RefreshToken) GetRefreshToken(
        int userId,
        string ip,
        RefreshToken? parentToken = null)
    {
        var newRawToken = Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));
        var now = DateTime.UtcNow;
        var newRefreshToken = new RefreshToken
        {
            TokenHash = hashService.HashToken(newRawToken),
            FamilyId = parentToken?.FamilyId ?? Guid.NewGuid(),
            UserId = parentToken?.UserId ?? userId,
            Created = now,
            CreatedByIp = ip,
            ExpiresAt = now.AddDays(jwtOptions.Value.RefreshTokenLifetimeDays),
            ParentTokenId = parentToken?.Id
        };

        return (newRawToken, newRefreshToken);
    }

    public Task RevokeTokenFamilyAsync(
        Guid familyId,
        string ip,
        RefreshToken.RevokeReason reason,
        CancellationToken cancellationToken)
        => db.Database.CreateExecutionStrategy().ExecuteAsync(async () =>
        {
            await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
            await LockUserRowsAsync(u => u.RefreshTokens.Any(t => t.FamilyId == familyId), cancellationToken);
            await db.RefreshTokens
                .Where(t => t.FamilyId == familyId && t.Revoked == null)
                .ExecuteUpdateAsync(
                    s => s
                        .SetProperty(t => t.Revoked, DateTime.UtcNow)
                        .SetProperty(t => t.RevokedByIp, ip)
                        .SetProperty(t => t.ReasonRevoked, reason),
                    cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        });

    public async Task RevokeAllForUserAsync(
        int userId,
        string ip,
        RefreshToken.RevokeReason reason,
        CancellationToken cancellationToken = default)
    {
        var now = DateTime.UtcNow;
        var active = await db.RefreshTokens
            .Where(t => t.UserId == userId && t.Revoked == null)
            .ToListAsync(cancellationToken);
        foreach (var token in active)
        {
            token.Revoked = now;
            token.RevokedByIp = ip;
            token.ReasonRevoked = reason;
        }
    }

    public async Task<RotatedSession?> RotateRefreshTokenAsync(HttpContext httpContext, CancellationToken cancellationToken)
    {
        var cookieToken = cookieService.GetRefreshTokenCookie(httpContext);
        if (cookieToken is null)
        {
            return null;
        }

        var cookieHash = hashService.HashToken(cookieToken);
        var storedToken = await db.RefreshTokens
            .AsNoTracking()
            .FirstOrDefaultAsync(t => t.TokenHash == cookieHash, cancellationToken);
        if (storedToken is null)
        {
            return null;
        }

        var user = await db.Users
            .IgnoreQueryFilters([AthlifyDbContext.OwnerFilter])
            .FirstOrDefaultAsync(u => u.Id == storedToken.UserId, cancellationToken);
        if (user is null)
        {
            return null;
        }

        var ip = ipService.GetIpAddress(httpContext);
        var (newRawToken, newRefreshToken) = GetRefreshToken(user.Id, ip, storedToken);
        if (!await TryRotateTokenAsync(ip, storedToken, newRefreshToken, cancellationToken))
        {
            await RejectUnrotatedTokenAsync(httpContext, ip, storedToken.Id, cancellationToken);
            return null;
        }

        return new RotatedSession(new TokenResponse(newRawToken, newRefreshToken.ExpiresAt), user);
    }

    private Task<int> LockUserRowsAsync(Expression<Func<User, bool>> match, CancellationToken cancellationToken)
        => db.Users
            .IgnoreQueryFilters([AthlifyDbContext.OwnerFilter])
            .Where(match)
            .ExecuteUpdateAsync(setters => setters.SetProperty(u => u.ModifiedAt, u => u.ModifiedAt), cancellationToken);

    private async Task<bool> TryRotateTokenAsync(
        string ip,
        RefreshToken stored,
        RefreshToken newRefreshToken,
        CancellationToken cancellationToken)
    {
        var strategy = db.Database.CreateExecutionStrategy();
        return await strategy.ExecuteAsync(async () =>
        {
            await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
            await LockUserRowsAsync(u => u.Id == stored.UserId, cancellationToken);
            var affectedRows = await db.RefreshTokens
                .Where(t => t.Id == stored.Id && t.Revoked == null && t.ExpiresAt > newRefreshToken.Created)
                .ExecuteUpdateAsync(
                    setters => setters
                        .SetProperty(t => t.Revoked, newRefreshToken.Created)
                        .SetProperty(t => t.RevokedByIp, ip)
                        .SetProperty(t => t.ReasonRevoked, RefreshToken.RevokeReason.Rotated),
                    cancellationToken);

            if (affectedRows > 1)
            {
                throw new InvalidOperationException("Refresh-token consumption affected more than one row.");
            }

            if (affectedRows == 1)
            {
                await db.RefreshTokens.AddAsync(newRefreshToken, cancellationToken);
                await db.SaveChangesAsync(cancellationToken);
                await transaction.CommitAsync(cancellationToken);
                return true;
            }

            await transaction.RollbackAsync(cancellationToken);
            return false;
        });
    }

    private async Task RejectUnrotatedTokenAsync(
        HttpContext httpContext,
        string ip,
        int tokenId,
        CancellationToken cancellationToken)
    {
        var currentToken = await db.RefreshTokens
            .AsNoTracking()
            .FirstOrDefaultAsync(token => token.Id == tokenId, cancellationToken);
        if (currentToken is null || currentToken.IsExpired && currentToken.Revoked is null)
        {
            return;
        }

        if (currentToken.Revoked is null)
        {
            throw new InvalidOperationException("Active refresh token could not be consumed.");
        }

        logger.RefreshTokenReused(currentToken.UserId, currentToken.FamilyId);
        await RevokeTokenFamilyAsync(currentToken.FamilyId, ip, RefreshToken.RevokeReason.ReuseDetected, cancellationToken);
        cookieService.DeleteRefreshTokenCookie(httpContext);
    }
}
