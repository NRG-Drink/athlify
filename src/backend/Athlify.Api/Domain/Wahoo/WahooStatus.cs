using Athlify.Model.Wahoo;

namespace Athlify.Api.Domain.Wahoo;

/// <summary>The signed-in user's Wahoo setup and latest synchronization.</summary>
public sealed record WahooStatus(
    bool Configured,
    string? ClientId,
    bool Connected,
    DateTime? LastSyncAt,
    SyncStatus LastSyncStatus,
    string? LastSyncError);
