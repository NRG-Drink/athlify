using Athlify.Api.Database;
using Athlify.Api.Domain.Activities;
using Athlify.Api.Domain.Tags;
using Bogus;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Tests.DatabaseSeeds;

[Category("DatabaseSeed")]
[NotInParallel]
[ClassDataSource<DatabaseSeedsFixture>(Shared = SharedType.None)]
public class ActivitySeeds(DatabaseSeedsFixture database)
{
    private static readonly string[] TagNames = ["endurance", "intervals", "commute", "hills"];

    [Test, Explicit]
    [Arguments(20261126, 720, 6)]
    public async Task InsertsRandomActivities(int seed, int numberOfEntries, int years)
    {
        if (numberOfEntries < 2)
        {
            throw new ArgumentOutOfRangeException(nameof(numberOfEntries), "At least two Activities must be inserted.");
        }

        var tags = await GetOrCreateTagsAsync();
        var activities = CreateActivityFaker(seed, tags, years).Generate(numberOfEntries);

        database.Context.Activities.AddRange(activities);
        await database.Context.SaveChangesAsync();

        var ids = activities.Select(activity => activity.Id).ToArray();
        var persistedActivities = await database.Context.Activities
            .AsNoTracking()
            .Where(activity => ids.Contains(activity.Id))
            .ToListAsync();

        await Assert.That(persistedActivities.Count).IsEqualTo(numberOfEntries);
        await Assert.That(persistedActivities.All(activity => activity.AverageSpeed is not null)).IsTrue();
    }

    [Test, Explicit]
    [Arguments(20261205, 5, 3, 2)]
    public async Task InsertsMergedActivities(int seed, int numberOfMerges, int originalsPerMerge, int years)
    {
        if (numberOfMerges < 1 || originalsPerMerge < ActivityMerging.MinimumMembers)
        {
            throw new ArgumentOutOfRangeException(
                nameof(originalsPerMerge),
                $"At least one merge with at least {ActivityMerging.MinimumMembers} originals must be inserted.");
        }

        var tags = await GetOrCreateTagsAsync();
        var activityFaker = CreateActivityFaker(seed, tags, years);
        var merging = new ActivityMerging();
        var merges = new List<Activity>();
        for (var index = 0; index < numberOfMerges; index++)
        {
            var originals = activityFaker.Generate(originalsPerMerge);
            AlignAsOneRide(originals);
            merges.Add(merging.Create(originals));
        }

        database.Context.Activities.AddRange(merges);
        await database.Context.SaveChangesAsync();

        var mergeIds = merges.Select(merge => merge.Id).ToArray();
        var originalCounts = await database.Context.Activities
            .IgnoreQueryFilters([AthlifyDbContext.NotMergeMemberFilter])
            .AsNoTracking()
            .Where(activity => activity.MergedIntoId != null && mergeIds.Contains(activity.MergedIntoId.Value))
            .GroupBy(activity => activity.MergedIntoId!.Value)
            .Select(group => group.Count())
            .ToListAsync();
        var listedIds = await database.Context.Activities
            .AsNoTracking()
            .Where(activity => mergeIds.Contains(activity.Id))
            .Select(activity => activity.Id)
            .ToListAsync();

        await Assert.That(listedIds.Count).IsEqualTo(numberOfMerges);
        await Assert.That(originalCounts.Count).IsEqualTo(numberOfMerges);
        await Assert.That(originalCounts.All(count => count == originalsPerMerge)).IsTrue();
    }

    [Test, Explicit]
    public async Task ClearsActivities()
    {
        var includeHidden = new[] { AthlifyDbContext.NotDeletedFilter, AthlifyDbContext.NotMergeMemberFilter };
        await database.Context.Activities.IgnoreQueryFilters(includeHidden).ExecuteDeleteAsync();

        await Assert.That(await database.Context.Activities.IgnoreQueryFilters(includeHidden).CountAsync()).IsEqualTo(0);
    }

    private Faker<Activity> CreateActivityFaker(int seed, List<Tag> tags, int years)
    {
        var now = DateTime.UtcNow;
        var to = now.AddDays(-1);
        var from = now.AddDays(-365 * years);
        return new Faker<Activity>()
            .UseSeed(seed)
            .RuleFor(activity => activity.UserId, _ => database.OwnerUserId)
            .RuleFor(activity => activity.Date, faker => DateTime.SpecifyKind(faker.Date.Between(from, to), DateTimeKind.Utc))
            .RuleFor(activity => activity.Type, faker => faker.PickRandom(Enum.GetValues<ActivityType>()))
            .RuleFor(activity => activity.Time, faker => faker.Random.Int(1800, 14400))
            .RuleFor(activity => activity.Distance, faker => Math.Round(faker.Random.Double(10, 120), 1))
            .RuleFor(
                activity => activity.ElevationGain,
                (faker, activity) => activity.Type == ActivityType.Indoor ? null : Math.Round(faker.Random.Double(50, 1500)))
            .RuleFor(activity => activity.Description, faker => faker.Lorem.Sentence(4))
            .RuleFor(activity => activity.HeartRateMin, faker => faker.Random.Bool(0.8f) ? faker.Random.Int(95, 115) : null)
            .RuleFor(
                activity => activity.HeartRateAverage,
                (faker, activity) => activity.HeartRateMin is null ? null : faker.Random.Int(125, 150))
            .RuleFor(
                activity => activity.HeartRateMax,
                (faker, activity) => activity.HeartRateMin is null ? null : faker.Random.Int(155, 185))
            .RuleFor(activity => activity.Mood, faker => faker.Random.Bool(0.85f) ? faker.PickRandom(Enum.GetValues<Mood>()) : null)
            .RuleFor(activity => activity.Effort, faker => faker.Random.Bool(0.85f) ? faker.Random.Int(1, 10) : null)
            .RuleFor(
                activity => activity.Wind,
                (faker, activity) => activity.Type == ActivityType.Indoor || faker.Random.Bool(0.15f)
                    ? null
                    : faker.PickRandom(Enum.GetValues<Wind>()))
            .RuleFor(activity => activity.Tags, faker => faker.PickRandom(tags, faker.Random.Int(1, 3)).ToList())
            .FinishWith((_, activity) => activity.Recalculate());
    }

    /// <summary>Makes the generated activities follow each other on one day with the type of the first, like a ride with stops.</summary>
    private static void AlignAsOneRide(List<Activity> originals)
    {
        var first = originals[0];
        var start = first.Date;
        foreach (var original in originals)
        {
            original.Date = start;
            original.Type = first.Type;
            if (first.Type == ActivityType.Indoor)
            {
                original.ElevationGain = null;
                original.Wind = null;
            }

            start = start.AddSeconds(original.Time).AddMinutes(45);
        }
    }

    private async Task<List<Tag>> GetOrCreateTagsAsync()
    {
        var normalizedNames = TagNames.Select(Tag.Normalize).ToList();
        var tags = await database.Context.Tags
            .Where(tag => normalizedNames.Contains(tag.NormalizedName))
            .ToListAsync();

        foreach (var name in TagNames.Where(name => tags.All(tag => tag.NormalizedName != Tag.Normalize(name))))
        {
            var tag = new Tag { UserId = database.OwnerUserId, Name = name, NormalizedName = Tag.Normalize(name) };
            database.Context.Tags.Add(tag);
            tags.Add(tag);
        }

        return tags;
    }
}
