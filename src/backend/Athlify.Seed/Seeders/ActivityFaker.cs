using Athlify.Api.Domain.Activities;
using Athlify.Api.Domain.Tags;
using Athlify.Seed.Core;
using Bogus;

namespace Athlify.Seed.Seeders;

/// <summary>Builds the random activities that the activity and merged-activity seeders share.</summary>
public sealed class ActivityFaker
{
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
            .RuleFor(activity => activity.Date, faker => DateTime.SpecifyKind(faker.Date.Between(from, to), DateTimeKind.Utc))
            .RuleFor(activity => activity.Type, faker => faker.PickRandom(typeList))
            .RuleFor(activity => activity.TypeId, (_, activity) => activity.Type?.Id)
            .RuleFor(activity => activity.Time, faker => faker.Random.Int(1800, 14400))
            .RuleFor(activity => activity.Distance, faker => Math.Round(faker.Random.Double(10, 120), 1))
            .RuleFor(
                activity => activity.ElevationGain,
                (faker, activity) => activity.Type == indoor ? null : Math.Round(faker.Random.Double(50, 1500)))
            .RuleFor(
                activity => activity.Tss,
                (faker, activity) => faker.Random.Bool(0.8f)
                    ? Math.Round(activity.Time / 3600.0 * faker.Random.Double(40, 90))
                    : null)
            .RuleFor(activity => activity.Description, faker => faker.Lorem.Sentence(4))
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
}
