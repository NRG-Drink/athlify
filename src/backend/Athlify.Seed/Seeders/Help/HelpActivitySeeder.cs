using Athlify.Model.Activities;
using Athlify.Model.Bikes;
using Athlify.Model.Tags;
using Athlify.Seed.Core;
using Bogus;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Seed.Seeders.Help;

/// <summary>The rides of <see cref="HelpSeason"/>; clearing removes every activity of the user, including merged and deleted ones.</summary>
public sealed class HelpActivitySeeder(HelpSeason season, SampleTags sampleTags, SampleTypes sampleTypes) : ISeeder
{
    /// <summary>What the rides of one kind have in common: TSS per hour, speed in km/h, climbing in metres per km, average heart rate and effort.</summary>
    private sealed record RideProfile(
        string TypeKey,
        string BikeModel,
        string Tag,
        double TssPerHour,
        double Speed,
        double Climb,
        int HeartRate,
        int Effort,
        string[] Names,
        string[] Descriptions);

    /// <summary>The week, before the race, whose Sunday ride was recorded in two parts and merged.</summary>
    private const int MergedWeek = 4;

    private const int Sunday = 6;

    private static readonly RideProfile IndoorIntervals = new(
        ActivityType.IndoorKey, "Ultimate", "Intervals", 75, 31, 0, 152, 8,
        ["Trainer intervals", "Threshold session"],
        ["Four times eight minutes.", "Short and hard."]);

    private static readonly Dictionary<HelpRideKind, RideProfile> Profiles = new()
    {
        [HelpRideKind.Commute] = new(
            ActivityType.RoadKey, "Chamonix", "Commute", 42, 20, 5, 122, 3,
            ["Ride to work", "Way home along the river"],
            ["Took the long way.", "Rain jacket needed."]),
        [HelpRideKind.Easy] = new(
            ActivityType.RoadKey, "Ultimate", "Recovery", 45, 25, 6, 124, 3,
            ["Coffee ride", "Easy spin"],
            ["Easy ride to recover.", "Stopped for coffee at the turn."]),
        [HelpRideKind.Steady] = new(
            ActivityType.GravelKey, "Diverge", "Endurance", 58, 22, 11, 136, 5,
            ["River path", "Backroad loop", "Vineyard tracks"],
            ["Steady pace, nothing fancy.", "Dry tracks, good grip."]),
        [HelpRideKind.Intervals] = new(
            ActivityType.RoadKey, "Ultimate", "Intervals", 75, 28, 14, 150, 8,
            ["Hill repeats", "Threshold intervals"],
            ["Five times up the hill.", "Pushed the climbs."]),
        [HelpRideKind.Long] = new(
            ActivityType.RoadKey, "Ultimate", "Endurance", 55, 27, 10, 138, 6,
            ["Long Sunday ride", "Lake round", "Two valleys"],
            ["Legs felt fresh from the start.", "Windy on the way back.", "Met the club halfway round."]),
        [HelpRideKind.Race] = new(
            ActivityType.RoadKey, "Ultimate", "Race", 72, 30, 12, 158, 10,
            ["Lake Gran Fondo"],
            ["Goal reached. Strong until the last climb."]),
    };

    private static readonly string[] TagNames = Profiles.Values.Select(profile => profile.Tag).Distinct().ToArray();

    public string Name => "help-activities";
    public IReadOnlyCollection<string> DependsOn => ["tags", "bikes", "gadgets"];
    public string? Profile => "help";

    public string Describe(SeedVolumes volumes)
        => "A season with a race as its goal, for the pictures of the help. Same for every size.";

    public async Task<int> SeedAsync(SeedContext context, CancellationToken cancellationToken)
    {
        var tags = await sampleTags.GetOrCreateAsync(context, TagNames, cancellationToken);
        var types = await sampleTypes.GetActivityTypesAsync(context, cancellationToken);
        var bikes = await context.Db.Bikes.Include(bike => bike.Gadgets).OrderBy(bike => bike.Id).ToListAsync(cancellationToken);
        var random = new Randomizer(context.SubSeed(Name));
        var mergedDay = season.Day(context.ReferenceDate, MergedWeek, Sunday);

        var activities = season.Rides(context.ReferenceDate)
            .Select(ride => Create(context, ride, tags, types, bikes, random))
            .Select(activity => DateOnly.FromDateTime(activity.Date) == mergedDay ? Merge(context, Halve(activity)) : activity)
            .ToList();
        activities.AddRange(TwoRecordingsOfOneRide(context, tags, types, bikes, random));

        context.Db.Activities.AddRange(activities);
        await context.Db.SaveChangesAsync(cancellationToken);
        return activities.Count;
    }

    public Task<int> ClearAsync(SeedContext context, CancellationToken cancellationToken)
        => context.AllActivities.ExecuteDeleteAsync(cancellationToken);

    public Task<int> CountAsync(SeedContext context, CancellationToken cancellationToken)
        => context.AllActivities.CountAsync(cancellationToken);

    private static Activity Create(
        SeedContext context,
        HelpRide ride,
        List<Tag> tags,
        IReadOnlyDictionary<string, ActivityType> types,
        List<Bike> bikes,
        Randomizer random)
    {
        var profile = ride is { Kind: HelpRideKind.Intervals, Day.Month: 12 or 1 or 2 }
            ? IndoorIntervals
            : Profiles[ride.Kind];
        var type = types[profile.TypeKey];
        var bike = bikes.Find(candidate => candidate.Model == profile.BikeModel) ?? bikes[0];
        var isIndoor = profile == IndoorIntervals;
        var minutes = (int)Math.Round(ride.Tss / profile.TssPerHour * 60);
        var distance = Math.Round(minutes / 60.0 * profile.Speed * random.Double(0.95, 1.05), 1);
        var heartRate = profile.HeartRate + random.Int(-3, 3);
        var activity = new Activity
        {
            UserId = context.UserId,
            Date = ride.Day.ToDateTime(new TimeOnly(StartHour(ride.Kind), random.Int(0, 11) * 5), DateTimeKind.Utc),
            Name = random.ArrayElement(profile.Names),
            Description = random.ArrayElement(profile.Descriptions),
            Type = type,
            TypeId = type.Id,
            Bike = bike,
            BikeId = bike.Id,
            Gadgets = [.. bike.Gadgets],
            Tags = tags.Where(tag => tag.NormalizedName == Tag.Normalize(profile.Tag)).ToList(),
            Time = minutes * 60,
            Distance = distance,
            ElevationGain = isIndoor ? null : Math.Round(distance * profile.Climb * random.Double(0.8, 1.2)),
            Tss = ride.Tss,
            HeartRateMin = heartRate - 38,
            HeartRateAverage = heartRate,
            HeartRateMax = heartRate + 26,
            Effort = profile.Effort,
            Mood = ride.Kind == HelpRideKind.Race ? 5 : random.Int(3, 5),
            Wind = isIndoor ? null : random.Int(1, 4),
        };
        activity.Recalculate();
        return activity;
    }

    private static int StartHour(HelpRideKind kind)
        => kind switch
        {
            HelpRideKind.Commute => 6,
            HelpRideKind.Intervals or HelpRideKind.Steady => 16,
            _ => 7,
        };

    private static Activity[] Halve(Activity activity)
    {
        var first = Part(activity, activity.Date);
        var second = Part(activity, activity.Date.AddSeconds(first.Time).AddMinutes(35));
        return [first, second];
    }

    private static Activity Part(Activity whole, DateTime start)
    {
        var part = new Activity
        {
            UserId = whole.UserId,
            Date = start,
            Name = whole.Name,
            Description = whole.Description,
            Type = whole.Type,
            TypeId = whole.TypeId,
            Bike = whole.Bike,
            BikeId = whole.BikeId,
            Gadgets = [.. whole.Gadgets],
            Tags = [.. whole.Tags],
            Time = whole.Time / 2,
            Distance = Math.Round(whole.Distance / 2, 1),
            ElevationGain = whole.ElevationGain is { } climb ? Math.Round(climb / 2) : null,
            Tss = whole.Tss / 2,
            HeartRateMin = whole.HeartRateMin,
            HeartRateAverage = whole.HeartRateAverage,
            HeartRateMax = whole.HeartRateMax,
            Effort = whole.Effort,
            Mood = whole.Mood,
            Wind = whole.Wind,
        };
        part.Recalculate();
        return part;
    }

    private static Activity Merge(SeedContext context, Activity[] parts)
    {
        var merged = new ActivityMerging().Create(parts);
        merged.UserId = context.UserId;
        return merged;
    }

    /// <summary>The newest Sunday ride, still in two parts, for the picture of merging.</summary>
    private Activity[] TwoRecordingsOfOneRide(
        SeedContext context,
        List<Tag> tags,
        IReadOnlyDictionary<string, ActivityType> types,
        List<Bike> bikes,
        Randomizer random)
    {
        var day = season.Day(context.ReferenceDate, weeksBeforeRace: -1, Sunday);
        return Halve(Create(context, new HelpRide(day, HelpRideKind.Long, 50), tags, types, bikes, random));
    }
}
