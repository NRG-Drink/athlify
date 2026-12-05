namespace Athlify.Api.Domain.Wahoo;

/// <summary>The part of the Wahoo Cloud API that Athlify uses.</summary>
public interface IWahooApi
{
    Uri AuthorizeUrl(string clientId, string redirectUri, string state);
    Task<WahooTokens> ExchangeCodeAsync(WahooApp app, string redirectUri, string code, CancellationToken cancellationToken);
    Task<WahooTokens> RefreshAsync(WahooApp app, string refreshToken, CancellationToken cancellationToken);
    Task<long> GetUserIdAsync(string accessToken, CancellationToken cancellationToken);
    Task EnsureWorkoutsReadableAsync(string accessToken, CancellationToken cancellationToken);
    Task DeauthorizeAsync(string accessToken, CancellationToken cancellationToken);
}

/// <summary>The decrypted client ID and secret of a user's Wahoo developer app.</summary>
public sealed record WahooApp(string ClientId, string ClientSecret);

/// <summary>A token pair as Wahoo issues it.</summary>
public sealed record WahooTokens(string AccessToken, string RefreshToken, TimeSpan Lifetime);

/// <summary>Why a Wahoo request failed.</summary>
public enum WahooFailure
{
    /// <summary>The grant is no longer valid.</summary>
    Unauthorized,

    /// <summary>The granted permissions do not cover the request.</summary>
    Forbidden,

    /// <summary>Too many requests.</summary>
    RateLimited,

    /// <summary>Wahoo is unreachable or answered unexpectedly.</summary>
    Unavailable,

    /// <summary>The stored tokens cannot be decrypted, usually because the key changed.</summary>
    TokenUnreadable,
}

public sealed class WahooApiException(WahooFailure failure, Exception? inner = null)
    : Exception($"The Wahoo request failed: {failure}.", inner)
{
    public WahooFailure Failure { get; } = failure;
}
