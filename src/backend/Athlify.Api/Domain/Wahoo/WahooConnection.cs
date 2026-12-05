using Athlify.Api.Domain.Common;

namespace Athlify.Api.Domain.Wahoo;

/// <summary>Outcome of the latest synchronization.</summary>
public enum SyncStatus
{
    Never,
    Success,
    Failed,
}

/// <summary>A user's Wahoo connection. Never exposed through the API: the tokens never leave the backend.</summary>
public class WahooConnection : Entity, IOwned
{
    public int UserId { get; set; }

    /// <summary>External Wahoo user id; one Wahoo account belongs to at most one Athlify user.</summary>
    public long WahooUserId { get; set; }

    /// <summary>Encrypted access token.</summary>
    public string AccessToken { get; set; } = string.Empty;

    /// <summary>Encrypted refresh token.</summary>
    public string RefreshToken { get; set; } = string.Empty;

    public DateTime TokenExpiresAt { get; set; }
    public DateTime? LastSyncAt { get; set; }
    public SyncStatus LastSyncStatus { get; set; } = SyncStatus.Never;

    /// <summary>Error code of the latest failed synchronization, never Wahoo's own text.</summary>
    public string? LastSyncError { get; set; }
}
