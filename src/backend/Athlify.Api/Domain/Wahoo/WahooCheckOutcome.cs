namespace Athlify.Api.Domain.Wahoo;

/// <summary>What a connection check found.</summary>
public enum WahooCheckOutcome
{
    /// <summary>Wahoo accepts the connection and Athlify may read the workouts.</summary>
    Ok,

    /// <summary>The grant was revoked or does not belong to the stored account; the connection was removed.</summary>
    Disconnected,

    /// <summary>The connection works but no longer allows reading workouts.</summary>
    MissingPermission,

    /// <summary>Wahoo asked to try again later; nothing changed.</summary>
    RateLimited,

    /// <summary>Wahoo could not be reached or answered unexpectedly; nothing changed.</summary>
    Unavailable,
}
