using Athlify.Api.Domain.Activities;
using Athlify.Api.Domain.Wahoo;
using Athlify.Model.Activities;

namespace Athlify.Api.Tests;

/// <summary>Mapping Wahoo workouts to activity values and finding likely duplicates.</summary>
public class WahooImportPlannerTests
{
    private static readonly DateTime Now = new(2026, 6, 30, 12, 0, 0, DateTimeKind.Utc);
    private static readonly DateTime Start = new(2026, 6, 20, 8, 0, 0, DateTimeKind.Utc);

    [Test]
    public async Task ARideTakesOverWahooValuesInAthlifyUnits()
    {
        var workout = new WahooWorkout(1, Start, 0, "  Morning Ride ", new(6060.4, 6600, 42300, 410, 142.4, 68.5, "Europe/Zurich"));

        var ride = Plan([workout]).NewRides.Single();

        await Assert.That(ride).IsEqualTo(new WahooRide(
            1, Start, ActivityType.RoadKey, 6060, 6600, 42.3, 410, 142, 68.5, "Morning Ride", "Europe/Zurich"));
    }

    [Test]
    [Arguments(0, ActivityType.RoadKey)]
    [Arguments(11, ActivityType.GravelKey)]
    [Arguments(13, ActivityType.MountainKey)]
    [Arguments(12, ActivityType.IndoorKey)]
    [Arguments(61, ActivityType.IndoorKey)]
    [Arguments(70, ActivityType.RoadKey)]
    public async Task CyclingTypesAreMapped(int typeId, string typeKey)
    {
        await Assert.That(Plan([Workout(1, typeId: typeId)]).NewRides.Single().TypeKey).IsEqualTo(typeKey);
    }

    [Test]
    public async Task InvalidOptionalValuesAreEmptied()
    {
        var workout = new WahooWorkout(1, Start, 0, new string('x', 2100), new(3600, 3000, null, -5, 300, 0, null));

        var ride = Plan([workout]).NewRides.Single();

        await Assert.That(ride.ElapsedTime).IsNull();
        await Assert.That(ride.Distance).IsEqualTo(0);
        await Assert.That(ride.ElevationGain).IsNull();
        await Assert.That(ride.HeartRateAverage).IsNull();
        await Assert.That(ride.Tss).IsNull();
        await Assert.That(ride.Name!.Length).IsEqualTo(Activity.MaxNameLength);
    }

    [Test]
    public async Task OtherSportsPlannedAndKnownWorkoutsAreIgnoredAndUnusableOnesCounted()
    {
        var plan = Plan(
        [
            Workout(1, typeId: 1),
            Workout(2, typeId: 17),
            new WahooWorkout(3, Start, 0, "planned", null),
            Workout(4),
            Workout(5, moving: 0),
            Workout(6, start: Now.AddDays(2)),
            Workout(7),
            Workout(7),
        ], known: [4]);

        await Assert.That(plan.NewRides.Select(r => r.WorkoutId)).IsEquivalentTo(new long[] { 7 });
        await Assert.That(plan.SkippedCount).IsEqualTo(2);
    }

    [Test]
    [Arguments(0, 44.0, 9000, true)]
    [Arguments(23, 40.0, 3600, true)]
    [Arguments(25, 40.0, 3600, false)]
    [Arguments(0, 45.0, 4000, false)]
    [Arguments(0, 90.0, 3900, true)]
    public async Task ARideIsDoubtfulWithinADayWithASimilarDistanceOrTime(
        int hoursApart,
        double distance,
        int time,
        bool doubtful)
    {
        var candidate = new WahooCandidate(10, Start.AddHours(hoursApart), time, distance);

        var plan = Plan([Workout(1, meters: 40000, moving: 3600)], candidates: [candidate]);

        await Assert.That(plan.Duplicates.Count).IsEqualTo(doubtful ? 1 : 0);
        await Assert.That(plan.NewRides.Count).IsEqualTo(doubtful ? 0 : 1);
    }

    [Test]
    [Arguments(2, 41.0, 3700, true)]
    [Arguments(2, 40.0, 3780, true)]
    [Arguments(2, 40.0, 3781, false)]
    [Arguments(2, 43.0, 3600, false)]
    [Arguments(2, 40.0, 4100, false)]
    [Arguments(17, 40.0, 3600, false)]
    public async Task OnlyACloseMatchOnTheSameLocalDayIsPreselected(
        int hoursLater,
        double distance,
        int time,
        bool preselected)
    {
        var candidate = new WahooCandidate(10, Start.AddHours(hoursLater), time, distance);

        var plan = Plan([Workout(1, meters: 40000, moving: 3600)], candidates: [candidate]);

        await Assert.That(plan.Duplicates.Single().Preselected).IsEqualTo(preselected);
    }

    [Test]
    public async Task TheLocalDayComesFromTheRideTimeZone()
    {
        var lateEvening = new DateTime(2026, 6, 20, 22, 30, 0, DateTimeKind.Utc);
        var candidate = new WahooCandidate(10, new DateTime(2026, 6, 20, 20, 0, 0, DateTimeKind.Utc), 3600, 40);

        var zurich = Plan([Workout(1, start: lateEvening, zone: "Europe/Zurich")], candidates: [candidate]);
        var unknown = Plan([Workout(1, start: lateEvening, zone: "Nowhere/City")], candidates: [candidate]);

        await Assert.That(zurich.Duplicates.Single().Preselected).IsFalse();
        await Assert.That(unknown.Duplicates.Single().Preselected).IsTrue();
    }

    [Test]
    public async Task OneManualActivityMatchesOnlyTheClosestRideAndNothingAmbiguousIsPreselected()
    {
        var candidate = new WahooCandidate(10, Start, 3600, 40);

        var plan = Plan([Workout(1, start: Start.AddHours(3)), Workout(2, start: Start.AddHours(1))], candidates: [candidate]);

        await Assert.That(plan.Duplicates.Single().Ride.WorkoutId).IsEqualTo(2);
        await Assert.That(plan.Duplicates.Single().Preselected).IsFalse();
        await Assert.That(plan.NewRides.Single().WorkoutId).IsEqualTo(1);
    }

    private static WahooWorkout Workout(
        long id,
        DateTime? start = null,
        int typeId = 0,
        double moving = 3600,
        double meters = 40000,
        string? zone = null) =>
        new(id, start ?? Start, typeId, null, new(moving, null, meters, null, null, null, zone));

    private static WahooImportPlan Plan(
        IReadOnlyList<WahooWorkout> workouts,
        long[]? known = null,
        WahooCandidate[]? candidates = null) =>
        new WahooImportPlanner().Plan(workouts, (known ?? []).ToHashSet(), candidates ?? [], Now);
}
