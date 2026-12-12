using Athlify.Api.Database;
using Athlify.Seed;
using Athlify.Seed.Core;
using Athlify.Seed.Seeders;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Athlify.Api.Tests.Seeding;

public class SeedRunnerTests
{
    private static readonly string[] All = ["all"];

    private readonly ServiceProvider services = SeedApplication.CreateServices(TextWriter.Null, TextReader.Null);

    private SeedRunner Runner => services.GetRequiredService<SeedRunner>();

    private async Task<Dictionary<string, int>> CountsAsync(SeedContext context) =>
        (await Runner.StatusAsync(context, CancellationToken.None)).ToDictionary(result => result.Area, result => result.Rows);

    [Test]
    public async Task ActivitiesAndEventsGetTheUsersTypesAndNoTypeIsDuplicated()
    {
        await using var database = new SeedTestDatabase();
        var context = await database.AddUserAsync("user", SeedSize.Small);

        await Runner.SeedAsync(context, ["activities", "merged-activities", "events"], reset: false, CancellationToken.None);
        await Runner.SeedAsync(context, ["tss"], reset: false, CancellationToken.None);

        await Assert.That(await context.Db.ActivityTypes.CountAsync()).IsEqualTo(4);
        await Assert.That(await context.Db.EventTypes.CountAsync()).IsEqualTo(7);
        await Assert.That(await context.Db.Activities.CountAsync(activity => activity.TypeId == null)).IsEqualTo(0);
        await Assert.That(await context.Db.Events.CountAsync(databaseEvent => databaseEvent.TypeId == null)).IsEqualTo(0);
    }

    [Test]
    public async Task SeedingAllInsertsTheDefaultVolumes()
    {
        await using var database = new SeedTestDatabase();
        var context = await database.AddUserAsync("user", SeedSize.Default);

        await Runner.SeedAsync(context, All, reset: false, CancellationToken.None);
        var counts = await CountsAsync(context);

        await Assert.That(counts["tags"]).IsEqualTo(8);
        await Assert.That(counts["activities"]).IsEqualTo(720 + 5 * 3 + 5);
        await Assert.That(counts["merged-activities"]).IsEqualTo(5);
        await Assert.That(counts["body-stats"]).IsEqualTo(400);
        await Assert.That(counts["events"]).IsEqualTo(20);
        await Assert.That(counts["bikes"]).IsEqualTo(3);
        await Assert.That(counts["gadgets"]).IsEqualTo(5);
        await Assert.That(counts["maintenance-cycles"]).IsEqualTo(8);
        await Assert.That(counts["assignments"]).IsEqualTo(40);
        await Assert.That(counts["tss-scenario"]).IsEqualTo(0);
        await Assert.That(await context.Db.Bikes.CountAsync(bike => bike.DeactivationDate != null)).IsEqualTo(1);
    }

    [Test]
    public async Task MergedActivitiesHideTheirOriginals()
    {
        await using var database = new SeedTestDatabase();
        var context = await database.AddUserAsync("user");

        await Runner.SeedAsync(context, ["merged-activities"], reset: false, CancellationToken.None);

        var listed = await context.Db.Activities.CountAsync();
        var all = await context.Db.Activities.IgnoreQueryFilters([AthlifyDbContext.NotMergeMemberFilter]).CountAsync();
        await Assert.That(listed).IsEqualTo(2);
        await Assert.That(all).IsEqualTo(2 + 2 * 2);
    }

    [Test]
    public async Task TheSameSeedAndDateGiveTheSameRows()
    {
        await using var database = new SeedTestDatabase();
        var first = await database.AddUserAsync("first");
        var second = await database.AddUserAsync("second");

        await Runner.SeedAsync(first, All, reset: false, CancellationToken.None);
        await Runner.SeedAsync(second, All, reset: false, CancellationToken.None);

        await Assert.That(await ProjectionAsync(second)).IsEquivalentTo(await ProjectionAsync(first));
    }

    [Test]
    public async Task AnotherSeedGivesOtherRows()
    {
        await using var database = new SeedTestDatabase();
        var first = await database.AddUserAsync("first", seed: 1);
        var second = await database.AddUserAsync("second", seed: 2);

        await Runner.SeedAsync(first, ["activities"], reset: false, CancellationToken.None);
        await Runner.SeedAsync(second, ["activities"], reset: false, CancellationToken.None);

        await Assert.That(await ProjectionAsync(second)).IsNotEquivalentTo(await ProjectionAsync(first));
    }

    [Test]
    public async Task ASecondRunSkipsAreasThatHaveRows()
    {
        await using var database = new SeedTestDatabase();
        var context = await database.AddUserAsync("user");
        await Runner.SeedAsync(context, All, reset: false, CancellationToken.None);
        var before = await CountsAsync(context);

        var results = await Runner.SeedAsync(context, All, reset: false, CancellationToken.None);

        await Assert.That(results.All(result => result.Action == AreaAction.Skipped)).IsTrue();
        await Assert.That(await CountsAsync(context)).IsEquivalentTo(before);
    }

    [Test]
    public async Task ResetReplacesTheNamedAreaAndKeepsTheRest()
    {
        await using var database = new SeedTestDatabase();
        var context = await database.AddUserAsync("user");
        await Runner.SeedAsync(context, All, reset: false, CancellationToken.None);
        var before = await CountsAsync(context);
        var oldIds = await context.Db.Events.Select(databaseEvent => databaseEvent.Id).ToListAsync();

        await Runner.SeedAsync(context, ["events"], reset: true, CancellationToken.None);

        var newIds = await context.Db.Events.Select(databaseEvent => databaseEvent.Id).ToListAsync();
        await Assert.That(await CountsAsync(context)).IsEquivalentTo(before);
        await Assert.That(newIds.Intersect(oldIds).Count()).IsEqualTo(0);
    }

    [Test]
    public async Task TagsAreNeverDuplicated()
    {
        await using var database = new SeedTestDatabase();
        var context = await database.AddUserAsync("user");

        await Runner.SeedAsync(context, ["activities", "bikes", "tags"], reset: false, CancellationToken.None);
        await Runner.SeedAsync(context, ["activities", "bikes"], reset: true, CancellationToken.None);

        var names = await context.Db.Tags.Select(tag => tag.NormalizedName).ToListAsync();
        await Assert.That(names.Distinct().Count()).IsEqualTo(names.Count);
    }

    [Test]
    public async Task ClearOnlyTouchesTheTargetUser()
    {
        await using var database = new SeedTestDatabase();
        var target = await database.AddUserAsync("target");
        var other = await database.AddUserAsync("other");
        await Runner.SeedAsync(target, All, reset: false, CancellationToken.None);
        await Runner.SeedAsync(other, All, reset: false, CancellationToken.None);
        var otherBefore = await CountsAsync(other);

        await Runner.ClearAsync(target, All, CancellationToken.None);

        await Assert.That((await CountsAsync(target)).Where(pair => pair.Key != "tss-scenario" && pair.Key != "tss-story").Sum(pair => pair.Value))
            .IsEqualTo(0);
        await Assert.That(await CountsAsync(other)).IsEquivalentTo(otherBefore);
    }

    [Test]
    public async Task ClearingAssignmentsKeepsTheActivities()
    {
        await using var database = new SeedTestDatabase();
        var context = await database.AddUserAsync("user");
        await Runner.SeedAsync(context, ["assignments"], reset: false, CancellationToken.None);
        var activities = (await CountsAsync(context))["activities"];

        await Runner.ClearAsync(context, ["assignments"], CancellationToken.None);

        var counts = await CountsAsync(context);
        await Assert.That(counts["assignments"]).IsEqualTo(0);
        await Assert.That(counts["activities"]).IsEqualTo(activities);
    }

    [Test]
    public async Task OneAreaSeedsItsPrerequisites()
    {
        await using var database = new SeedTestDatabase();
        var context = await database.AddUserAsync("user");

        var results = await Runner.SeedAsync(context, ["maintenance-cycles"], reset: false, CancellationToken.None);

        var counts = await CountsAsync(context);
        await Assert.That(results.Select(result => result.Area)).IsEquivalentTo(new[] { "tags", "bikes", "gadgets", "maintenance-cycles" });
        await Assert.That(counts["maintenance-cycles"]).IsEqualTo(counts["bikes"] + counts["gadgets"]);
        await Assert.That(counts["activities"]).IsEqualTo(0);
    }

    [Test]
    public async Task AssignmentsWithoutActiveBikesInsertNothing()
    {
        await using var database = new SeedTestDatabase();
        var context = await database.AddUserAsync("user");
        await Runner.SeedAsync(context, ["gadgets", "activities"], reset: false, CancellationToken.None);
        await context.Db.Bikes.ExecuteUpdateAsync(
            setters => setters.SetProperty(bike => bike.DeactivationDate, SeedTestDatabase.ReferenceDate));

        var results = await Runner.SeedAsync(context, ["assignments"], reset: false, CancellationToken.None);

        await Assert.That(results.Single(result => result.Area == "assignments").Rows).IsEqualTo(0);
    }

    [Test]
    public async Task TheTssProfileUsesTheReferenceDateAndClearsByDescription()
    {
        await using var database = new SeedTestDatabase();
        var context = await database.AddUserAsync("user");
        await Runner.SeedAsync(context, ["activities", "tss"], reset: false, CancellationToken.None);

        var newest = await context.Db.Activities.Where(activity => activity.Description == TssStorySeeder.Description)
            .MaxAsync(activity => activity.Date);
        await Runner.ClearAsync(context, ["tss"], CancellationToken.None);

        var counts = await CountsAsync(context);
        await Assert.That(DateOnly.FromDateTime(newest)).IsLessThan(SeedTestDatabase.ReferenceDate);
        await Assert.That(counts["tss-scenario"]).IsEqualTo(0);
        await Assert.That(counts["tss-story"]).IsEqualTo(0);
        await Assert.That(counts["activities"]).IsEqualTo(60);
    }

    private static async Task<List<string>> ProjectionAsync(SeedContext context)
    {
        var activities = await context.Db.Activities
            .IgnoreQueryFilters([AthlifyDbContext.NotMergeMemberFilter])
            .OrderBy(activity => activity.Date).ThenBy(activity => activity.Time)
            .Select(activity => $"{activity.Date:O}|{activity.Type}|{activity.Time}|{activity.Distance}|{activity.Tss}|{activity.Description}")
            .ToListAsync();
        var bodyStats = await context.Db.BodyStats.OrderBy(entry => entry.Date)
            .Select(entry => $"{entry.Date:O}|{entry.Weight}")
            .ToListAsync();
        var bikes = await context.Db.Bikes.OrderBy(bike => bike.Brand).ThenBy(bike => bike.Model).ThenBy(bike => bike.PurchaseDate)
            .Select(bike => $"{bike.Brand}|{bike.Model}|{bike.PurchaseDate}|{bike.DeactivationDate}")
            .ToListAsync();
        return [.. activities, .. bodyStats, .. bikes];
    }
}
