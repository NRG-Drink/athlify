using Athlify.Api.Domain.Common;
using Athlify.Model.Activities;
using Athlify.Model.Database;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;
using System.Globalization;

namespace Athlify.Api.Domain.Wahoo;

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

    private static WahooRideValues Values(WahooRide ride, IReadOnlyDictionary<string, ActivityType> types)
        => new(
            ride.WorkoutId.ToString(CultureInfo.InvariantCulture),
            ride.Date,
            types.GetValueOrDefault(ride.TypeKey),
            ride.Time,
            ride.Distance,
            ride.ElevationGain,
            ride.Name);

    private static int RequireUser(ICurrentUser currentUser)
        => currentUser.UserId ?? throw DomainGraphQLException.NotAuthenticated();
}
