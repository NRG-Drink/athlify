using System.Text.RegularExpressions;

namespace Athlify.Api.Domain.Auth;

/// <summary>Cookie settings of the sign-in. Environment variable prefix: <c>Auth__</c>.</summary>
public sealed partial class AuthOptions
{
    public const string SectionName = "Auth";
    public const string DefaultRefreshCookieName = "refreshToken";

    /// <summary>Name of the HTTP-only refresh cookie. Empty means the default.</summary>
    public string RefreshCookieName { get; init; } = DefaultRefreshCookieName;

    public string EffectiveRefreshCookieName
        => string.IsNullOrWhiteSpace(RefreshCookieName) ? DefaultRefreshCookieName : RefreshCookieName;

    public bool IsValid()
        => CookieNamePattern().IsMatch(EffectiveRefreshCookieName);

    [GeneratedRegex("^[!#$%&'*+\\-.^_`|~0-9A-Za-z]+$")]
    private static partial Regex CookieNamePattern();
}
