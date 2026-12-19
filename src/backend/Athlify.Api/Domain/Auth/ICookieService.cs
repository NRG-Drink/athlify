namespace Athlify.Api.Domain.Auth;

public interface ICookieService
{
    string CookiePath { get; }
    string RefreshTokenCookieName { get; }

    string? GetRefreshTokenCookie(HttpContext http);
    void SetRefreshTokenCookie(HttpContext http, TokenResponse tokenResponse);
    void DeleteRefreshTokenCookie(HttpContext http);
    CookieOptions GetRefreshTokenCookieOptions(DateTime expiresAt);
}
