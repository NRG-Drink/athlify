using Athlify.Api.Domain.Activities;
using Athlify.Seed.Core;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Seed.Seeders;

/// <summary>Eleven days of activities with known TSS (same day, no TSS, merged) for the TSS manual test.</summary>
public sealed class TssScenarioSeeder(TssActivities tssActivities, SampleTypes sampleTypes) : ISeeder
{
    /// <summary>Description of the activities of the scenario, to find them again.</summary>
    public const string Description = "TSS test scenario";

    public string Name => "tss-scenario";
    public IReadOnlyCollection<string> DependsOn => [];
    public string? Profile => "tss";

    public string Describe(SeedVolumes volumes) => "Eleven days of activities with known TSS for the TSS manual test. Same for every size.";

    public async Task<int> SeedAsync(SeedContext context, CancellationToken cancellationToken)
    {
        var road = (await sampleTypes.GetActivityTypesAsync(context, cancellationToken))[ActivityType.RoadKey];
        var today = context.ReferenceDateTime.AddHours(8);
        var activities = new List<Activity>();
        for (var daysAgo = 10; daysAgo >= 6; daysAgo--)
        {
            activities.Add(Create(context, road, today.AddDays(-daysAgo), 100));
        }

        activities.Add(Create(context, road, today.AddDays(-3), 60));
        activities.Add(Create(context, road, today.AddDays(-3).AddHours(5), 40));
        activities.Add(Create(context, road, today.AddDays(-2), null));

        var mergeStart = today.AddDays(-1);
        var merged = new ActivityMerging().Create(
        [
            Create(context, road, mergeStart, 50),
            Create(context, road, mergeStart.AddHours(3), 30),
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

    private Activity Create(SeedContext context, ActivityType road, DateTime date, double? tss) =>
        tssActivities.Create(context, road, date, tss, Description);
}
