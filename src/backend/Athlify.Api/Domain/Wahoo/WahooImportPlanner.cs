using Athlify.Api.Domain.Activities;
using Athlify.Api.Domain.Common;
using Athlify.Model.Activities;

namespace Athlify.Api.Domain.Wahoo;

/// <summary>A Wahoo ride translated into the values of an activity.</summary>
public sealed record WahooRide(
    long WorkoutId,
    DateTime Date,
    string TypeKey,
    int Time,
    int? ElapsedTime,
    double Distance,
    double? ElevationGain,
    int? HeartRateAverage,
    double? Tss,
    string? Name,
    string? TimeZone);

/// <summary>A manual activity a Wahoo ride may be the same as.</summary>
public sealed record WahooCandidate(int ActivityId, DateTime Date, int Time, double Distance);

/// <summary>
/// A ride that looks like a manual activity. <c>Preselected</c> is true when the match is close enough to suggest
/// linking.
/// </summary>
public sealed record WahooDuplicate(WahooRide Ride, WahooCandidate Activity, bool Preselected);

/// <summary>
/// What a synchronization would do: rides to import, rides to decide and the number of unusable ones.
/// </summary>
public sealed record WahooImportPlan(
    IReadOnlyList<WahooRide> NewRides,
    IReadOnlyList<WahooDuplicate> Duplicates,
    int SkippedCount)
{
    public bool IsEmpty => NewRides.Count == 0 && Duplicates.Count == 0;
}

/// <summary>Translates Wahoo workouts into activity values and finds likely duplicates. Reads and writes nothing.</summary>
public sealed class WahooImportPlanner
{
    private static readonly IReadOnlyDictionary<int, string> TypeKeys = new Dictionary<int, string>
    {
        [0] = ActivityType.RoadKey,
        [11] = ActivityType.GravelKey,
        [12] = ActivityType.IndoorKey,
        [13] = ActivityType.MountainKey,
        [14] = ActivityType.RoadKey,
        [15] = ActivityType.RoadKey,
        [16] = ActivityType.RoadKey,
        [49] = ActivityType.IndoorKey,
        [61] = ActivityType.IndoorKey,
        [64] = ActivityType.RoadKey,
        [68] = ActivityType.IndoorKey,
        [70] = ActivityType.RoadKey,
    };

    private const double MatchShare = 0.10;
    private const double MatchMinimumKilometers = 1;
    private const double MatchMinimumSeconds = 5 * 60;
    private const double PreselectDistanceShare = 0.05;
    private const double PreselectTimeShare = 0.05;

    /// <summary>How far apart a ride and a manual activity may start to be the same ride.</summary>
    public TimeSpan MatchWindow { get; } = TimeSpan.FromHours(24);

    public WahooImportPlan Plan(
        IEnumerable<WahooWorkout> workouts,
        IReadOnlySet<long> knownWorkoutIds,
        IReadOnlyList<WahooCandidate> candidates,
        DateTime now)
    {
        var rides = new List<WahooRide>();
        var skipped = 0;
        foreach (var workout in workouts.DistinctBy(w => w.Id))
        {
            if (workout.Summary is not { } summary
                || !TypeKeys.TryGetValue(workout.TypeId, out var typeKey)
                || knownWorkoutIds.Contains(workout.Id))
            {
                continue;
            }

            if (ToRide(workout, summary, typeKey, now) is { } ride)
            {
                rides.Add(ride);
            }
            else
            {
                skipped++;
            }
        }

        var duplicates = Match(rides, candidates);
        var doubtful = duplicates.Select(d => d.Ride.WorkoutId).ToHashSet();
        return new WahooImportPlan(
            rides.Where(r => !doubtful.Contains(r.WorkoutId)).OrderByDescending(r => r.Date).ToList(),
            duplicates.OrderByDescending(d => d.Ride.Date).ToList(),
            skipped);
    }

    private WahooRide? ToRide(WahooWorkout workout, WahooWorkoutSummary summary, string typeKey, DateTime now)
    {
        var date = UtcDateTime.Normalize(workout.Starts);
        if (RoundedPositive(summary.MovingSeconds) is not { } time
            || date > now.AddDays(UtcDateTime.FutureToleranceDays))
        {
            return null;
        }

        var elapsed = RoundedPositive(summary.ElapsedSeconds);
        var heartRate = RoundedPositive(summary.HeartRateAverage);
        var name = Text.OrNull(workout.Name);
        return new WahooRide(
            workout.Id,
            date,
            typeKey,
            time,
            elapsed >= time ? elapsed : null,
            summary.DistanceMeters is >= 0 and var meters ? meters / 1000 : 0,
            summary.AscentMeters is >= 0 ? summary.AscentMeters : null,
            heartRate is >= ActivityValidation.MinHeartRate and <= ActivityValidation.MaxHeartRate ? heartRate : null,
            summary.Tss is > 0 and <= ActivityValidation.MaxTss ? summary.Tss : null,
            name?.Length > Activity.MaxNameLength
                ? name[..Activity.MaxNameLength]
                : name,
            summary.TimeZone);
    }

    private int? RoundedPositive(double? value) =>
        value is >= 0.5 and <= int.MaxValue ? (int)Math.Round(value.Value, MidpointRounding.AwayFromZero) : null;

    private List<WahooDuplicate> Match(IReadOnlyList<WahooRide> rides, IReadOnlyList<WahooCandidate> candidates)
    {
        var pairs = (
            from ride in rides
            from candidate in candidates
            where IsPossibleMatch(ride, candidate)
            select (Ride: ride, Candidate: candidate, IsClose: IsCloseMatch(ride, candidate))).ToList();
        var close = pairs.Where(p => p.IsClose).ToList();
        var closeByRide = close.CountBy(p => p.Ride.WorkoutId).ToDictionary();
        var closeByActivity = close.CountBy(p => p.Candidate.ActivityId).ToDictionary();

        var matchedRides = new HashSet<long>();
        var matchedActivities = new HashSet<int>();
        var duplicates = new List<WahooDuplicate>();
        foreach (var (ride, candidate, isClose) in pairs
                     .OrderByDescending(p => p.IsClose)
                     .ThenBy(p => (p.Ride.Date - p.Candidate.Date).Duration()))
        {
            if (matchedRides.Contains(ride.WorkoutId) || matchedActivities.Contains(candidate.ActivityId))
            {
                continue;
            }

            matchedRides.Add(ride.WorkoutId);
            matchedActivities.Add(candidate.ActivityId);
            duplicates.Add(new WahooDuplicate(
                ride,
                candidate,
                isClose
                    && closeByRide[ride.WorkoutId] == 1
                    && closeByActivity[candidate.ActivityId] == 1));
        }

        return duplicates;
    }

    private bool IsPossibleMatch(WahooRide ride, WahooCandidate candidate) =>
        (ride.Date - candidate.Date).Duration() <= MatchWindow
        && (Math.Abs(ride.Distance - candidate.Distance) <= Math.Max(ride.Distance * MatchShare, MatchMinimumKilometers)
            || Math.Abs(ride.Time - candidate.Time) <= Math.Max(ride.Time * MatchShare, MatchMinimumSeconds));

    private bool IsCloseMatch(WahooRide ride, WahooCandidate candidate) =>
        LocalDay(ride.Date, ride.TimeZone) == LocalDay(candidate.Date, ride.TimeZone)
        && Math.Abs(ride.Distance - candidate.Distance) <= ride.Distance * PreselectDistanceShare
        && Math.Abs(ride.Time - candidate.Time) <= ride.Time * PreselectTimeShare;

    private DateOnly LocalDay(DateTime utc, string? timeZone)
    {
        var zone = timeZone is not null && TimeZoneInfo.TryFindSystemTimeZoneById(timeZone, out var found)
            ? found
            : TimeZoneInfo.Utc;
        return DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(UtcDateTime.Normalize(utc), zone));
    }
}
