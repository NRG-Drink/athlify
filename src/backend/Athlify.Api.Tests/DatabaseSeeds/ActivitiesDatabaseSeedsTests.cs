using Athlify.Api.Database;
using Athlify.Api.Domain.Activities;
using Athlify.Api.Domain.Tags;
using Athlify.Api.Domain.Users;
using Bogus;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Tests.DatabaseSeeds;

[Category("DatabaseSeed")]
[NotInParallel]
[ClassDataSource<DatabaseSeedsFixture>(Shared = SharedType.None)]
public class ActivitySeeds(DatabaseSeedsFixture database)
{
    private static readonly string[] TagNames = ["endurance", "intervals", "commute", "hills"];

    /// <summary>Description of the activities of the TSS test scenario, to find them again.</summary>
    private const string TssScenarioDescription = "TSS test scenario";

    /// <summary>Description of the activities of the TSS training story, to find them again.</summary>
    private const string TssTrainingStoryDescription = "TSS training story";

    /// <summary>Days of the TSS training story; the last one is yesterday.</summary>
    private const int TrainingStoryDays = 182;

    private static readonly int[] StoryBaseWeek = [60, 0, 80, 0, 70, 110, 0];
    private static readonly int[] StoryBlock = [130, 120, 140, 0, 130, 150, 120, 140, 130, 110];
    private static readonly int[] StoryRestartWeek = [50, 0, 60, 0, 50, 80, 0];
    private static readonly int[] StoryBuildWeek = [70, 0, 90, 0, 80, 120, 0];
    private static readonly int[] StoryTaperWeek = [40, 0, 50, 0, 30, 0, 0];

    [Test, Explicit]
    [Arguments(20261126, 720, 6)]
    public async Task InsertsRandomActivities(int seed, int numberOfEntries, int years)
    {
        if (numberOfEntries < 2)
        {
            throw new ArgumentOutOfRangeException(nameof(numberOfEntries), "At least two Activities must be inserted.");
        }

        var tags = await GetOrCreateTagsAsync();
        var activities = CreateActivityFaker(seed, tags, await GetOrCreateTypesAsync(), years).Generate(numberOfEntries);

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
        var activityFaker = CreateActivityFaker(seed, tags, await GetOrCreateTypesAsync(), years);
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
    public async Task InsertsTssTestScenario()
    {
        var road = (await GetOrCreateTypesAsync())[0];
        var today = DateTime.UtcNow.Date.AddHours(8);
        var activities = new List<Activity>();
        for (var daysAgo = 10; daysAgo >= 6; daysAgo--)
        {
            activities.Add(CreateScenarioActivity(road, today.AddDays(-daysAgo), 100));
        }

        activities.Add(CreateScenarioActivity(road, today.AddDays(-3), 60));
        activities.Add(CreateScenarioActivity(road, today.AddDays(-3).AddHours(5), 40));
        activities.Add(CreateScenarioActivity(road, today.AddDays(-2), null));

        var mergeStart = today.AddDays(-1);
        var merged = new ActivityMerging().Create(
        [
            CreateScenarioActivity(road, mergeStart, 50),
            CreateScenarioActivity(road, mergeStart.AddHours(3), 30),
        ]);
        activities.Add(merged);

        database.Context.Activities.AddRange(activities);
        await database.Context.SaveChangesAsync();

        var mergedId = merged.Id;
        var mergedTss = await database.Context.Activities
            .AsNoTracking()
            .Where(activity => activity.Id == mergedId)
            .Select(activity => activity.Tss)
            .SingleAsync();

        await Assert.That(mergedTss).IsEqualTo(80);

        var sameDay = today.AddDays(-3);
        var sameDayTss = await database.Context.Activities
            .AsNoTracking()
            .Where(activity => activity.Description == TssScenarioDescription
                && activity.Date >= sameDay
                && activity.Date < sameDay.AddDays(1))
            .Select(activity => activity.Tss)
            .ToListAsync();

        await Assert.That(sameDayTss.Count).IsEqualTo(2);
        await Assert.That(sameDayTss.Sum()).IsEqualTo(100);
    }

    [Test, Explicit]
    public async Task InsertsTssTrainingStory()
    {
        var road = (await GetOrCreateTypesAsync())[0];
        var start = DateTime.UtcNow.Date.AddDays(-TrainingStoryDays).AddHours(8);
        var activities = new List<Activity>();
        for (var day = 0; day < TrainingStoryDays; day++)
        {
            var tss = TrainingStoryTss(day);
            if (tss > 0)
            {
                activities.Add(CreateScenarioActivity(road, start.AddDays(day), tss, TssTrainingStoryDescription));
            }
        }

        activities.Add(CreateScenarioActivity(road, start.AddDays(10).AddHours(9), 25, TssTrainingStoryDescription));
        activities.Add(CreateScenarioActivity(road, start.AddDays(12), null, TssTrainingStoryDescription));
        activities.Add(new ActivityMerging().Create(
        [
            CreateScenarioActivity(road, start.AddDays(45), 40, TssTrainingStoryDescription),
            CreateScenarioActivity(road, start.AddDays(45).AddHours(3), 30, TssTrainingStoryDescription),
        ]));

        database.Context.Activities.AddRange(activities);
        await database.Context.SaveChangesAsync();

        var storyTss = await database.Context.Activities
            .AsNoTracking()
            .Where(activity => activity.Description == TssTrainingStoryDescription && activity.Date >= start)
            .Select(activity => activity.Tss)
            .ToListAsync();
        var expectedTotal = Enumerable.Range(0, TrainingStoryDays).Sum(TrainingStoryTss) + 25 + 70;

        await Assert.That(storyTss.Sum()).IsEqualTo(expectedTotal);
        await Assert.That(storyTss.Count(tss => tss is null)).IsEqualTo(1);
    }

    /// <summary>
    /// The daily TSS of the training story by day index (0 is the oldest): twelve base weeks with every fourth week
    /// easy, a ten day hard block, a ten day break, five restart weeks, six build weeks and a taper week.
    /// </summary>
    private static int TrainingStoryTss(int day)
    {
        if (day < 84)
        {
            var week = day / 7;
            var percent = week % 4 == 3 ? 60 : 80 + 2 * week;
            return (StoryBaseWeek[day % 7] * percent + 50) / 100;
        }

        return day switch
        {
            < 94 => StoryBlock[day - 84],
            < 104 => 0,
            < 140 => StoryRestartWeek[(day - 104) % 7],
            < 175 => StoryBuildWeek[(day - 140) % 7],
            _ => StoryTaperWeek[(day - 175) % 7],
        };
    }

    [Test, Explicit]
    public async Task ClearsActivities()
    {
        var includeHidden = new[] { AthlifyDbContext.NotDeletedFilter, AthlifyDbContext.NotMergeMemberFilter };
        await database.Context.Activities.IgnoreQueryFilters(includeHidden).ExecuteDeleteAsync();

        await Assert.That(await database.Context.Activities.IgnoreQueryFilters(includeHidden).CountAsync()).IsEqualTo(0);
    }

    private Faker<Activity> CreateActivityFaker(int seed, List<Tag> tags, List<ActivityType> types, int years)
    {
        var now = DateTime.UtcNow;
        var to = now.AddDays(-1);
        var from = now.AddDays(-365 * years);
        return new Faker<Activity>()
            .UseSeed(seed)
            .RuleFor(activity => activity.UserId, _ => database.OwnerUserId)
            .RuleFor(activity => activity.Date, faker => DateTime.SpecifyKind(faker.Date.Between(from, to), DateTimeKind.Utc))
            .RuleFor(activity => activity.Type, faker => faker.PickRandom(types))
            .RuleFor(activity => activity.Time, faker => faker.Random.Int(1800, 14400))
            .RuleFor(activity => activity.Distance, faker => Math.Round(faker.Random.Double(10, 120), 1))
            .RuleFor(
                activity => activity.ElevationGain,
                (faker, activity) => activity.Type!.SystemKey == ActivityType.IndoorKey ? null : Math.Round(faker.Random.Double(50, 1500)))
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
                (faker, activity) => activity.Type!.SystemKey == ActivityType.IndoorKey || faker.Random.Bool(0.15f)
                    ? null
                    : faker.Random.Int(1, 5))
            .RuleFor(activity => activity.Tags, faker => faker.PickRandom(tags, faker.Random.Int(1, 3)).ToList())
            .FinishWith((_, activity) => activity.Recalculate());
    }

    private Activity CreateScenarioActivity(ActivityType road, DateTime date, double? tss, string description = TssScenarioDescription)
    {
        var activity = new Activity
        {
            UserId = database.OwnerUserId,
            Date = DateTime.SpecifyKind(date, DateTimeKind.Utc),
            Type = road,
            Time = 3600,
            Distance = 30,
            Tss = tss,
            Description = description,
        };
        activity.Recalculate();
        return activity;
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
            if (first.Type!.SystemKey == ActivityType.IndoorKey)
            {
                original.ElevationGain = null;
                original.Wind = null;
            }

            start = start.AddSeconds(original.Time).AddMinutes(45);
        }
    }

    private async Task<List<ActivityType>> GetOrCreateTypesAsync()
    {
        await new InitialTagsAndTypes().AddMissingAsync(database.Context, database.OwnerUserId, Language.En, default);
        await database.Context.SaveChangesAsync();
        return await database.Context.ActivityTypes.OrderBy(type => type.Id).ToListAsync();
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
