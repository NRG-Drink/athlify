using Athlify.Api.Domain.Activities;
using Athlify.Seed.Core;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Seed.Seeders;

/// <summary>
/// A 182 day training story (base weeks, a hard block, a break, restart, build and taper) that ends yesterday, for
/// the fitness and form charts.
/// </summary>
public sealed class TssStorySeeder(TssActivities tssActivities, SampleTypes sampleTypes) : ISeeder
{
    /// <summary>Description of the activities of the story, to find them again.</summary>
    public const string Description = "TSS training story";

    /// <summary>Days of the story; the last one is yesterday.</summary>
    public const int Days = 182;

    private static readonly int[] BaseWeek = [60, 0, 80, 0, 70, 110, 0];
    private static readonly int[] Block = [130, 120, 140, 0, 130, 150, 120, 140, 130, 110];
    private static readonly int[] RestartWeek = [50, 0, 60, 0, 50, 80, 0];
    private static readonly int[] BuildWeek = [70, 0, 90, 0, 80, 120, 0];
    private static readonly int[] TaperWeek = [40, 0, 50, 0, 30, 0, 0];

    public string Name => "tss-story";
    public IReadOnlyCollection<string> DependsOn => [];
    public string? Profile => "tss";

    public string Describe(SeedVolumes volumes) => $"{Days} days of training with known TSS for the fitness charts. Same for every size.";

    public async Task<int> SeedAsync(SeedContext context, CancellationToken cancellationToken)
    {
        var road = (await sampleTypes.GetActivityTypesAsync(context, cancellationToken))[ActivityType.RoadKey];
        var start = context.ReferenceDateTime.AddDays(-Days).AddHours(8);
        var activities = new List<Activity>();
        for (var day = 0; day < Days; day++)
        {
            var tss = DailyTss(day);
            if (tss > 0)
            {
                activities.Add(Create(context, road, start.AddDays(day), tss));
            }
        }

        activities.Add(Create(context, road, start.AddDays(10).AddHours(9), 25));
        activities.Add(Create(context, road, start.AddDays(12), null));
        var merged = new ActivityMerging().Create(
        [
            Create(context, road, start.AddDays(45), 40),
            Create(context, road, start.AddDays(45).AddHours(3), 30),
        ]);
        merged.UserId = context.UserId;
        activities.Add(merged);

        context.Db.Activities.AddRange(activities);
        await context.Db.SaveChangesAsync(cancellationToken);
        return activities.Count;
    }

    public Task<int> ClearAsync(SeedContext context, CancellationToken cancellationToken) =>
        tssActivities.WithDescription(context, Description).ExecuteDeleteAsync(cancellationToken);

    public Task<int> CountAsync(SeedContext context, CancellationToken cancellationToken) =>
        tssActivities.WithDescription(context, Description).CountAsync(cancellationToken);

    /// <summary>The daily TSS by day index (0 is the oldest): twelve base weeks with every fourth easy, a ten day block, a ten day break, five restart weeks, six build weeks and a taper week.</summary>
    public int DailyTss(int day)
    {
        if (day < 84)
        {
            var week = day / 7;
            var percent = week % 4 == 3 ? 60 : 80 + 2 * week;
            return (BaseWeek[day % 7] * percent + 50) / 100;
        }

        return day switch
        {
            < 94 => Block[day - 84],
            < 104 => 0,
            < 140 => RestartWeek[(day - 104) % 7],
            < 175 => BuildWeek[(day - 140) % 7],
            _ => TaperWeek[(day - 175) % 7],
        };
    }

    private Activity Create(SeedContext context, ActivityType road, DateTime date, double? tss) =>
        tssActivities.Create(context, road, date, tss, Description);
}
