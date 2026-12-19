using Athlify.Api.Domain.Activities;
using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.Users;
using Athlify.Model.Activities;
using Athlify.Model.Database;
using Athlify.Model.Users;
using Athlify.Model.Wahoo;
using HotChocolate.Types.Relay;
using Microsoft.EntityFrameworkCore;
using System.Globalization;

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

/// <summary>The values of a Wahoo ride; the Wahoo id travels as a string.</summary>
public sealed record WahooRideValues(
    string WahooWorkoutId,
    DateTime Date,
    ActivityType? Type,
    int Time,
    double Distance,
    double? ElevationGain,
    string? Name);

/// <summary>The manual activity a ride may be the same as.</summary>
public sealed record WahooMatch(
    [property: ID<Activity>] int ActivityId,
    DateTime Date,
    int Time,
    double Distance);

/// <summary>A possible duplicate to decide.</summary>
public sealed record WahooDuplicateRide(WahooRideValues Ride, WahooMatch Match, bool Preselected);

/// <summary>What a synchronization would do.</summary>
public sealed record WahooPreview(
    int NewRideCount,
    double NewRideDistance,
    IReadOnlyList<WahooDuplicateRide> Duplicates,
    int SkippedCount);

/// <summary>What an import did; <c>SingleRide</c> is set when exactly one ride was imported.</summary>
public sealed record WahooImportResult(
    int ImportedCount,
    double ImportedDistance,
    int LinkedCount,
    int WaitingCount,
    int SkippedCount,
    int StaleCount,
    WahooRideValues? SingleRide);

/// <summary>The user's choice for a possible duplicate; a ride without one stays for later.</summary>
public record WahooRideDecisionInput
{
    public string WahooWorkoutId { get; set; } = string.Empty;
    public WahooDecisionAction Action { get; set; }

    [ID<Activity>]
    public int? ActivityId { get; set; }

    [ID<ActivityType>]
    public int? TypeId { get; set; }
}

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
        CancellationToken cancellationToken)
        => connections.GetStatusAsync(db, cancellationToken);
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
        CancellationToken cancellationToken)
        => (await connections.StartAsync(db, RequireUser(currentUser), redirectUri, cancellationToken)).AbsoluteUri;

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

    public async Task<WahooPreview> PreviewWahooSync(
        ICurrentUser currentUser,
        AthlifyDbContext db,
        WahooSync sync,
        CancellationToken cancellationToken)
    {
        var plan = await sync.PreviewAsync(db, RequireUser(currentUser), cancellationToken);
        var types = await TypesByKeyAsync(db, cancellationToken);
        return new WahooPreview(
            plan.NewRides.Count,
            plan.NewRides.Sum(r => r.Distance),
            plan.Duplicates
                .Select(d => new WahooDuplicateRide(
                    Values(d.Ride, types),
                    new WahooMatch(
                        d.Activity.ActivityId,
                        d.Activity.Date,
                        d.Activity.Time,
                        d.Activity.Distance),
                    d.Preselected))
                .ToList(),
            plan.SkippedCount);
    }

    public async Task<WahooImportResult> ImportWahooSync(
        IReadOnlyList<WahooRideDecisionInput> decisions,
        ICurrentUser currentUser,
        AthlifyDbContext db,
        WahooSync sync,
        CancellationToken cancellationToken)
    {
        var chosen = decisions
            .Select(d => new WahooDecision(
                long.TryParse(d.WahooWorkoutId, out var workoutId) ? workoutId : 0,
                d.Action,
                d.ActivityId,
                d.TypeId))
            .ToList();
        var outcome = await sync.ImportAsync(db, RequireUser(currentUser), chosen, cancellationToken);
        var types = await TypesByKeyAsync(db, cancellationToken);
        return new WahooImportResult(
            outcome.Imported.Count,
            outcome.Imported.Sum(r => r.Distance),
            outcome.LinkedCount,
            outcome.WaitingCount,
            outcome.SkippedCount,
            outcome.StaleCount,
            outcome.Imported.Count == 1 ? Values(outcome.Imported[0], types) : null);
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

    private static Task<Dictionary<string, ActivityType>> TypesByKeyAsync(
        AthlifyDbContext db,
        CancellationToken cancellationToken)
        => db.ActivityTypes
            .AsNoTracking()
            .Where(t => t.SystemKey != null)
            .ToDictionaryAsync(t => t.SystemKey!, cancellationToken);

    private static WahooRideValues Values(WahooRide ride, IReadOnlyDictionary<string, ActivityType> types) => new(
        ride.WorkoutId.ToString(CultureInfo.InvariantCulture),
        ride.Date,
        types.GetValueOrDefault(ride.TypeKey),
        ride.Time,
        ride.Distance,
        ride.ElevationGain,
        ride.Name);

    private static int RequireUser(ICurrentUser currentUser)
        => currentUser.UserId ?? throw DomainErrors.NotAuthenticated();
}
