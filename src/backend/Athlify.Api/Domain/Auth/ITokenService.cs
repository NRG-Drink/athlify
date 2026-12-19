using Athlify.Model.Auth;
using Athlify.Model.Users;

namespace Athlify.Api.Domain.Auth;

public interface ITokenService
{
    TokenResponse GenerateAccessToken(User dbUser);
    Task<TokenResponse?> TryGenerateRefreshTokenAsync(User user, string ip, string? passwordHash);
    Task RevokeTokenFamily(Guid familyId, string ip, RefreshToken.RevokeReason reason = RefreshToken.RevokeReason.ReuseDetected);
    Task RevokeAllForUserAsync(
        int userId,
        string ip,
        RefreshToken.RevokeReason reason,
        CancellationToken cancellationToken = default);
    Task<(TokenResponse Token, User User)> RotateRefreshTokenOrThrow(HttpContext httpContext);
}
