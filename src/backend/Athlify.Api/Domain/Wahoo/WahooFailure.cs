namespace Athlify.Api.Domain.Wahoo;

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
