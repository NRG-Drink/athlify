using Athlify.Model.Activities;
using Athlify.Model.Common;
using Athlify.Seed.Core;
using Athlify.Seed.Seeders.Help;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

namespace Athlify.Seed.Tests;

[Category("#Unit")]
[Category("Seed")]
public class HelpProfileTests
{
    private static readonly string[] Help = ["help"];

    private readonly IHost host = Program.CreateHost(TextWriter.Null, TextReader.Null);
    private readonly HelpSeason season = new();

    private SeedRunner Runner => host.Services.GetRequiredService<SeedRunner>();

    [Test]
    public async Task TheProfileFillsEveryAreaTheHelpShows()
    {
        await using var database = new SeedTestDatabase();
        var context = await database.AddUserAsync("user", SeedSize.Default);

        await Runner.SeedAsync(context, Help, reset: false, CancellationToken.None);

        var activities = await context.Db.Activities.Include(activity => activity.Gadgets).ToListAsync();
        await Assert.That(activities.All(activity => activity.BikeId != null && activity.Name != null && activity.Tss > 0)).IsTrue();
        await Assert.That(activities.Count(activity => activity.Source == Source.Merged)).IsEqualTo(1);
        await Assert.That(activities.Max(activity => DateOnly.FromDateTime(activity.Date))).IsLessThan(context.ReferenceDate);
        await Assert.That(await context.Db.Events.CountAsync()).IsEqualTo(9);
        await Assert.That(await context.Db.BodyStats.CountAsync()).IsEqualTo(152);
        await Assert.That(await context.Db.MaintenanceCycles.CountAsync()).IsEqualTo(5);
    }

    [Test]
    public async Task ASecondRunChangesNothing()
    {
        await using var database = new SeedTestDatabase();
        var context = await database.AddUserAsync("user");
        await Runner.SeedAsync(context, Help, reset: false, CancellationToken.None);

        var results = await Runner.SeedAsync(context, Help, reset: false, CancellationToken.None);

        await Assert.That(results.All(result => result.Action == AreaAction.Skipped)).IsTrue();
    }

    [Test]
    public async Task TheRaceIsOnASundayInTheSecondWeekBeforeTheReferenceDate()
    {
        await Assert.That(season.RaceDay(new DateOnly(2026, 6, 15))).IsEqualTo(new DateOnly(2026, 6, 7));
        await Assert.That(season.RaceDay(new DateOnly(2026, 6, 21))).IsEqualTo(new DateOnly(2026, 6, 7));
    }

    /// <summary>The page help/src/content/docs/training.mdx quotes these numbers.</summary>
    [Test]
    [Arguments(22, 6, 103, 19, 18, 1)]
    [Arguments(14, 6, 170, 28, 34, -6)]
    [Arguments(13, 6, 40, 24, 14, 10)]
    [Arguments(2, 6, 440, 47, 72, -25)]
    [Arguments(0, 5, 184, 41, 29, 12)]
    [Arguments(0, 6, 385, 47, 66, -19)]
    [Arguments(-1, 6, 110, 42, 36, 6)]
    public async Task TheSeasonGivesTheNumbersOfTheRaceExample(
        int week, int weekday, int lastSevenDays, int fitness, int fatigue, int form)
    {
        await using var database = new SeedTestDatabase();
        var context = await database.AddUserAsync("user");
        await Runner.SeedAsync(context, Help, reset: false, CancellationToken.None);
        var until = season.Day(context.ReferenceDate, week, weekday);

        var activities = await context.Db.Activities.ToListAsync();
        var (ctl, atl) = Load(activities, until);
        var recent = activities
            .Where(activity => DateOnly.FromDateTime(activity.Date) > until.AddDays(-7)
                && DateOnly.FromDateTime(activity.Date) <= until)
            .Sum(activity => activity.Tss ?? 0);

        await Assert.That($"{recent:0} {ctl:0} {atl:0} {ctl - atl:0}")
            .IsEqualTo($"{lastSevenDays} {fitness} {fatigue} {form}");
    }

    private static (double Fitness, double Fatigue) Load(List<Activity> activities, DateOnly until)
    {
        var daily = activities.ToLookup(activity => DateOnly.FromDateTime(activity.Date), activity => activity.Tss ?? 0);
        var (fitness, fatigue) = (0.0, 0.0);
        for (var day = daily.Min(group => group.Key); day <= until; day = day.AddDays(1))
        {
            var load = daily[day].Sum();
            fitness += (load - fitness) / 42;
            fatigue += (load - fatigue) / 7;
        }

        return (fitness, fatigue);
    }
}
