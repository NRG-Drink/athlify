using Athlify.Model.Activities;
using Athlify.Model.Tags;
using Athlify.Seed.Core;
using Bogus;

namespace Athlify.Seed.Seeders;

/// <summary>Builds the random activities that the activity and merged-activity seeders share.</summary>
public sealed class ActivityFaker
{
    /// <summary>The rides of one activity type: typical speed in km/h, climbing in metres per km, names and notes.</summary>
    private sealed record RideProfile(double Speed, double Climb, string[] Names);

    private static readonly IReadOnlyDictionary<string, RideProfile> Profiles = new Dictionary<string, RideProfile>
    {
        [ActivityType.RoadKey] = new(27, 10, ["Morning loop", "Lake round", "Evening spin", "Hill repeats", "Coffee ride", "Long Sunday ride"]),
        [ActivityType.MountainKey] = new(15, 28, ["Forest trails", "Ridge tour", "After-work singletrack", "Summit attempt"]),
        [ActivityType.GravelKey] = new(22, 12, ["River path", "Gravel explorer", "Vineyard tracks", "Backroad loop"]),
        [ActivityType.IndoorKey] = new(30, 0, ["Trainer intervals", "Recovery spin", "Threshold session", "Endurance on the trainer"]),
    };

    private static readonly string[] Descriptions =
    [
        "Legs felt fresh from the start.",
        "Steady pace, nothing fancy.",
        "Windy on the way back.",
        "Pushed the climbs a bit.",
        "Easy ride to recover.",
        "Met the club halfway round.",
        "Stopped for coffee at the turn.",
    ];

    public Faker<Activity> Create(
        SeedContext context,
        string seederName,
        List<Tag> tags,
        IReadOnlyDictionary<string, ActivityType> types,
        int years)
    {
        var typeList = types.Values.ToList();
        var indoor = types[ActivityType.IndoorKey];
        var to = context.ReferenceDateTime.AddDays(-1);
        var from = context.ReferenceDateTime.AddDays(-365 * years);
        return new Faker<Activity>()
            .UseSeed(context.SubSeed(seederName))
            .RuleFor(activity => activity.UserId, _ => context.UserId)
            .RuleFor(activity => activity.Date, faker => faker.Date.Between(from, to).Date.AddMinutes(faker.Random.Int(6 * 60, 18 * 60)))
            .RuleFor(activity => activity.Type, faker => faker.PickRandom(typeList))
            .RuleFor(activity => activity.TypeId, (_, activity) => activity.Type?.Id)
            .RuleFor(activity => activity.Name, (faker, activity) => faker.PickRandom(ProfileOf(activity).Names))
            .RuleFor(activity => activity.Time, faker => faker.Random.Int(1800, 14400))
            .RuleFor(
                activity => activity.Distance,
                (faker, activity) => Math.Round(activity.Time / 3600.0 * ProfileOf(activity).Speed * faker.Random.Double(0.85, 1.15), 1))
            .RuleFor(
                activity => activity.ElevationGain,
                (faker, activity) => activity.Type == indoor
                    ? null
                    : Math.Round(activity.Distance * ProfileOf(activity).Climb * faker.Random.Double(0.5, 1.5)))
            .RuleFor(
                activity => activity.Tss,
                (faker, activity) => faker.Random.Bool(0.8f)
                    ? Math.Round(activity.Time / 3600.0 * faker.Random.Double(40, 90))
                    : null)
            .RuleFor(activity => activity.Description, faker => faker.PickRandom(Descriptions))
            .RuleFor(activity => activity.HeartRateMin, faker => faker.Random.Bool(0.8f) ? faker.Random.Int(95, 115) : null)
            .RuleFor(
                activity => activity.HeartRateAverage,
                (faker, activity) => activity.HeartRateMin is null ? null : faker.Random.Int(125, 150))
            .RuleFor(
                activity => activity.HeartRateMax,
                (faker, activity) => activity.HeartRateMin is null ? null : faker.Random.Int(155, 185))
            .RuleFor(activity => activity.Mood, faker => faker.Random.Bool(0.85f) ? faker.Random.Int(1, 5) : null)
            .RuleFor(activity => activity.Effort, faker => faker.Random.Bool(0.85f) ? faker.Random.Int(1, 10) : null)
            .RuleFor(
                activity => activity.Wind,
                (faker, activity) => activity.Type == indoor || faker.Random.Bool(0.15f)
                    ? null
                    : faker.Random.Int(1, 5))
            .RuleFor(activity => activity.Tags, faker => faker.PickRandom(tags, faker.Random.Int(1, 3)).ToList())
            .FinishWith((_, activity) => activity.Recalculate());
    }

    private static RideProfile ProfileOf(Activity activity)
        => Profiles.GetValueOrDefault(activity.Type?.SystemKey ?? ActivityType.RoadKey, Profiles[ActivityType.RoadKey]);
}
