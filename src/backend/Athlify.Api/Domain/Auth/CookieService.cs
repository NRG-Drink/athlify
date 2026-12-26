using Microsoft.Extensions.Options;

namespace Athlify.Api.Domain.Auth;

public sealed class CookieService(IOptions<AuthOptions> options)
{
    /// <summary>Authentication scheme that only the image route accepts.</summary>
    public const string ImageScheme = "ImageCookie";

    public string CookiePath { get; } = "/auth";
    public string ImageCookiePath { get; } = "/api/images";
    public string ImageCookieName { get; } = options.Value.EffectiveRefreshCookieName + ".image";
    public string RefreshTokenCookieName { get; } = options.Value.EffectiveRefreshCookieName;

    public string? GetRefreshTokenCookie(HttpContext http)
        => http.Request.Cookies.TryGetValue(RefreshTokenCookieName, out var rt)
            ? rt
            : null;

    public void SetRefreshTokenCookie(HttpContext http, TokenResponse tokenResponse)
    {
        var options = GetRefreshTokenCookieOptions(tokenResponse.ExpiresAt.UtcDateTime);
        http.Response.Cookies.Append(RefreshTokenCookieName, tokenResponse.Token, options);
    }

    public void DeleteRefreshTokenCookie(HttpContext http) => http.Response.Cookies.Delete(RefreshTokenCookieName, new CookieOptions { Path = CookiePath });

    public void SetImageCookie(HttpContext http, TokenResponse imageToken)
    {
        var options = GetRefreshTokenCookieOptions(imageToken.ExpiresAt.UtcDateTime);
        options.Path = ImageCookiePath;
        http.Response.Cookies.Append(ImageCookieName, imageToken.Token, options);
    }

    public void DeleteImageCookie(HttpContext http) => http.Response.Cookies.Delete(ImageCookieName, new CookieOptions { Path = ImageCookiePath });

    public CookieOptions GetRefreshTokenCookieOptions(DateTime expiresAt)
        => new()
        {
            HttpOnly = true,                          // invisible to JS (XSS protection)
            Secure = true,                            // HTTPS only
            SameSite = SameSiteMode.Strict,           // CSRF protection
            Expires = expiresAt,
            Path = CookiePath                         // scoped!
        };
}
