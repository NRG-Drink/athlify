using Athlify.Model.Wahoo;

namespace Athlify.Api.Domain.Wahoo;

/// <summary>
/// The signed-in user's Wahoo setup as the API shows it: whether the server allows it, the client ID they entered
/// whether their account is connected and how the latest synchronization went.
/// </summary>
public sealed record WahooStatus(
    bool Configured,
    string? ClientId,
    bool Connected,
    DateTime? LastSyncAt,
    SyncStatus LastSyncStatus,
    string? LastSyncError);
