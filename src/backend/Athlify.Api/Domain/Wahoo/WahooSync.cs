using Athlify.Api.Domain.Common;
using Athlify.Model.Activities;
using Athlify.Model.Common;
using Athlify.Model.Database;
using Athlify.Model.Wahoo;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Athlify.Api.Domain.Wahoo;

/// <summary>Previews and imports the rides of the signed-in user. Nothing about a preview is stored.</summary>
public sealed class WahooSync(
    IWahooApi api,
    WahooConnections connections,
    WahooImportPlanner planner,
    TimeProvider timeProvider,
    ILogger<WahooSync> logger)
{
    private const int PageSize = 100;
    private const int MaxPages = 200;

    public Task<WahooImportPlan> PreviewAsync(AthlifyDbContext db, int userId, CancellationToken cancellationToken)
        => RecordFailureAsync(db, userId, async () =>
        {
            var plan = await PlanAsync(db, userId, cancellationToken);
            if (plan.IsEmpty)
            {
                await RecordSuccessAsync(db, cancellationToken);
                await db.SaveChangesAsync(cancellationToken);
            }

            return plan;
        }, cancellationToken);

    public Task<WahooImportOutcome> ImportAsync(
        AthlifyDbContext db,
        int userId,
        IReadOnlyList<WahooDecision> decisions,
        CancellationToken cancellationToken)
        => RecordFailureAsync(db, userId, async () =>
        {
            var plan = await PlanAsync(db, userId, cancellationToken);
            var outcome = await ApplyAsync(db, plan, decisions, cancellationToken);
            await RecordSuccessAsync(db, cancellationToken);
            await db.SaveChangesAsync(cancellationToken);
            return outcome;
        }, cancellationToken);

    private async Task<WahooImportPlan> PlanAsync(AthlifyDbContext db, int userId, CancellationToken cancellationToken)
    {
        var workouts = await FetchAsync(db, userId, cancellationToken);
        var activities = db.Activities.IgnoreQueryFilters(
            [AthlifyDbContext.NotDeletedFilter, AthlifyDbContext.NotMergeMemberFilter]);
        var known = await activities
            .Where(a => a.WahooWorkoutId != null)
            .Select(a => a.WahooWorkoutId!.Value)
            .ToHashSetAsync(cancellationToken);
        known.UnionWith(await db.WahooSkippedWorkouts.Select(s => s.WorkoutId).ToListAsync(cancellationToken));
        var candidates = await CandidatesAsync(activities, workouts.Where(w => !known.Contains(w.Id)), cancellationToken);
        return planner.Plan(workouts, known, candidates, Now());
    }

    private async Task<List<WahooCandidate>> CandidatesAsync(
        IQueryable<Activity> activities,
        IEnumerable<WahooWorkout> unknownWorkouts,
        CancellationToken cancellationToken)
    {
        var starts = unknownWorkouts.Select(w => w.Starts.ToUtc()).ToList();
        if (starts.Count == 0)
        {
            return [];
        }

        var earliest = starts.Min() - planner.MatchWindow;
        var latest = starts.Max() + planner.MatchWindow;
        return await activities
            .Where(a => a.Source == Source.Manual && a.WahooWorkoutId == null && a.DeletedAt == null)
            .Where(a => a.Date >= earliest && a.Date <= latest)
            .Select(a => new WahooCandidate(a.Id, a.Date, a.Time, a.Distance))
            .ToListAsync(cancellationToken);
    }

    private async Task<List<WahooWorkout>> FetchAsync(
        AthlifyDbContext db,
        int userId,
        CancellationToken cancellationToken)
    {
        var workouts = new List<WahooWorkout>();
        for (var page = 1; page <= MaxPages; page++)
        {
            var current = page;
            var result = await connections.CallAsync(
                db,
                userId,
                token => api.GetWorkoutsAsync(token, current, PageSize, cancellationToken),
                cancellationToken);
            workouts.AddRange(result.Workouts);
            if (result.Workouts.Count == 0 || workouts.Count >= result.Total)
            {
                return workouts;
            }
        }

        throw new WahooApiException(WahooFailure.Unavailable);
    }

    private async Task<WahooImportOutcome> ApplyAsync(
        AthlifyDbContext db,
        WahooImportPlan plan,
        IReadOnlyList<WahooDecision> decisions,
        CancellationToken cancellationToken)
    {
        var chosen = decisions.DistinctBy(d => d.WorkoutId).ToDictionary(d => d.WorkoutId);
        var types = await db.ActivityTypes.ToListAsync(cancellationToken);
        var imported = new List<WahooRide>();
        var links = new Dictionary<int, WahooRide>();
        var waiting = 0;
        var stale = 0;

        foreach (var ride in plan.NewRides)
        {
            switch (chosen.GetValueOrDefault(ride.WorkoutId))
            {
                case { Action: WahooDecisionAction.Skip }:
                    Skip(db, ride);
                    break;
                case { Action: WahooDecisionAction.Link }:
                    stale++;
                    break;
                case var decision:
                    Import(db, ride, TypeFor(types, ride, decision?.TypeId), imported);
                    break;
            }
        }

        foreach (var (ride, candidate, _) in plan.Duplicates)
        {
            switch (chosen.GetValueOrDefault(ride.WorkoutId))
            {
                case null:
                    waiting++;
                    break;
                case { Action: WahooDecisionAction.Skip }:
                    Skip(db, ride);
                    break;
                case { Action: WahooDecisionAction.Import } decision:
                    Import(db, ride, TypeFor(types, ride, decision.TypeId), imported);
                    break;
                case var decision when decision.ActivityId == candidate.ActivityId:
                    links.Add(candidate.ActivityId, ride);
                    break;
                default:
                    stale++;
                    break;
            }
        }

        await LinkAsync(db, links, cancellationToken);
        var planned = plan.NewRides.Concat(plan.Duplicates.Select(d => d.Ride)).Select(r => r.WorkoutId).ToHashSet();
        stale += chosen.Keys.Count(id => !planned.Contains(id));
        return new WahooImportOutcome(imported, links.Count, waiting, plan.SkippedCount, stale);
    }

    private ActivityType? TypeFor(IReadOnlyList<ActivityType> types, WahooRide ride, int? chosenId)
        => chosenId is null
            ? types.FirstOrDefault(t => t.SystemKey == ride.TypeKey)
            : types.FirstOrDefault(t => t.Id == chosenId)
                ?? throw DomainGraphQLException.Validation("Activity type not found.");

    private void Import(AthlifyDbContext db, WahooRide ride, ActivityType? type, List<WahooRide> imported)
    {
        var activity = new Activity
        {
            Date = ride.Date,
            Type = type,
            Time = ride.Time,
            ElapsedTime = ride.ElapsedTime,
            Distance = ride.Distance,
            ElevationGain = ride.ElevationGain,
            HeartRateAverage = ride.HeartRateAverage,
            Tss = ride.Tss,
            Name = ride.Name,
            Source = Source.Wahoo,
            WahooWorkoutId = ride.WorkoutId,
        };
        activity.Recalculate();
        db.Activities.Add(activity);
        imported.Add(ride);
    }

    private void Skip(AthlifyDbContext db, WahooRide ride)
        => db.WahooSkippedWorkouts.Add(new WahooSkippedWorkout { WorkoutId = ride.WorkoutId });

    private async Task LinkAsync(
        AthlifyDbContext db,
        IReadOnlyDictionary<int, WahooRide> ridesByActivity,
        CancellationToken cancellationToken)
    {
        if (ridesByActivity.Count == 0)
        {
            return;
        }

        var ids = ridesByActivity.Keys.ToList();
        var activities = await ActivityMerging.WithoutMemberFilter(db)
            .Where(a => ids.Contains(a.Id))
            .ToListAsync(cancellationToken);
        foreach (var activity in activities)
        {
            var ride = ridesByActivity[activity.Id];
            activity.WahooWorkoutId = ride.WorkoutId;
            if (activity.ElapsedTime is null && ride.ElapsedTime >= activity.Time)
            {
                activity.ElapsedTime = ride.ElapsedTime;
            }

            activity.Tss ??= ride.Tss;
        }
    }

    private async Task RecordSuccessAsync(AthlifyDbContext db, CancellationToken cancellationToken)
    {
        var connection = await db.WahooConnections.FirstAsync(cancellationToken);
        connection.LastSyncAt = Now();
        connection.LastSyncStatus = SyncStatus.Success;
        connection.LastSyncError = null;
    }

    private async Task<T> RecordFailureAsync<T>(
        AthlifyDbContext db,
        int userId,
        Func<Task<T>> synchronize,
        CancellationToken cancellationToken)
    {
        try
        {
            return await synchronize();
        }
        catch (WahooApiException exception)
        {
            logger.RequestFailed(exception, "synchronizing", userId);
            var code = connections.ErrorCode(exception.Failure, DomainGraphQLException.WahooAuthorizationRevokedCode);
            await SaveFailureAsync(db, code, cancellationToken);
            throw DomainGraphQLException.Wahoo(code);
        }
        catch (DbUpdateException exception)
            when (exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            await SaveFailureAsync(db, DomainGraphQLException.WahooSyncConflictCode, cancellationToken);
            throw DomainGraphQLException.Wahoo(DomainGraphQLException.WahooSyncConflictCode);
        }
    }

    private async Task SaveFailureAsync(AthlifyDbContext db, string code, CancellationToken cancellationToken)
    {
        db.ChangeTracker.Clear();
        var connection = await db.WahooConnections.FirstOrDefaultAsync(cancellationToken);
        if (connection is null)
        {
            return;
        }

        connection.LastSyncAt = Now();
        connection.LastSyncStatus = SyncStatus.Failed;
        connection.LastSyncError = code;
        await db.SaveChangesAsync(cancellationToken);
    }

    private DateTime Now() => timeProvider.GetUtcNow().UtcDateTime;
}
