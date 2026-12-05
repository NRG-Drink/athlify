using Athlify.Api.Database;
using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.Users;

namespace Athlify.Api.Domain.Wahoo;

/// <summary>
/// The signed-in user's Wahoo setup as the API shows it: whether the server allows it, the client ID they entered
/// and whether their account is connected.
/// </summary>
public sealed record WahooStatus(bool Configured, string? ClientId, bool Connected);

/// <summary>Result of disconnecting; <c>Deauthorized</c> is false when Wahoo may still hold the grant.</summary>
public sealed record WahooDisconnectResult(WahooStatus Status, bool Deauthorized);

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

/// <summary>Result of a connection check with the status as it is afterwards.</summary>
public sealed record WahooCheckResult(WahooCheckOutcome Outcome, WahooStatus Status);

[QueryType]
public sealed partial class WahooQuery
{
    public Task<WahooStatus> GetWahooStatus(
        AthlifyDbContext db,
        WahooConnections connections,
        CancellationToken cancellationToken) =>
        connections.GetStatusAsync(db, cancellationToken);
}

[MutationType]
public sealed partial class WahooMutation
{
    public async Task<WahooStatus> SaveWahooCredentials(
        string clientId,
        string clientSecret,
        AthlifyDbContext db,
        WahooConnections connections,
        CancellationToken cancellationToken)
    {
        await connections.SaveCredentialsAsync(db, clientId, clientSecret, cancellationToken);
        return await connections.GetStatusAsync(db, cancellationToken);
    }

    public async Task<WahooStatus> RemoveWahooCredentials(
        AthlifyDbContext db,
        WahooConnections connections,
        CancellationToken cancellationToken)
    {
        await connections.RemoveCredentialsAsync(db, cancellationToken);
        return await connections.GetStatusAsync(db, cancellationToken);
    }

    public async Task<string> StartWahooConnection(
        string redirectUri,
        ICurrentUser currentUser,
        AthlifyDbContext db,
        WahooConnections connections,
        CancellationToken cancellationToken) =>
        (await connections.StartAsync(db, RequireUser(currentUser), redirectUri, cancellationToken)).AbsoluteUri;

    public async Task<WahooStatus> CompleteWahooConnection(
        string code,
        string state,
        ICurrentUser currentUser,
        AthlifyDbContext db,
        WahooConnections connections,
        CancellationToken cancellationToken)
    {
        await connections.ConnectAsync(db, RequireUser(currentUser), code, state, cancellationToken);
        return await connections.GetStatusAsync(db, cancellationToken);
    }

    public async Task<WahooCheckResult> CheckWahooConnection(
        ICurrentUser currentUser,
        AthlifyDbContext db,
        WahooConnections connections,
        CancellationToken cancellationToken)
    {
        var outcome = await connections.CheckAsync(db, RequireUser(currentUser), cancellationToken);
        return new WahooCheckResult(outcome, await connections.GetStatusAsync(db, cancellationToken));
    }

    public async Task<WahooDisconnectResult> DisconnectWahoo(
        ICurrentUser currentUser,
        AthlifyDbContext db,
        WahooConnections connections,
        CancellationToken cancellationToken)
    {
        var deauthorized = await connections.DisconnectAsync(db, RequireUser(currentUser), cancellationToken);
        return new WahooDisconnectResult(await connections.GetStatusAsync(db, cancellationToken), deauthorized);
    }

    private static int RequireUser(ICurrentUser currentUser) =>
        currentUser.UserId ?? throw DomainErrors.NotAuthenticated();
}
