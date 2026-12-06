using Athlify.Seed.Core;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Seed.Seeders;

/// <summary>Random activities over several years; clearing removes every activity of the user, including merged and deleted ones.</summary>
public sealed class ActivitySeeder(SampleTags sampleTags, ActivityFaker activityFaker) : ISeeder
{
    public string Name => "activities";
    public IReadOnlyCollection<string> DependsOn => ["tags"];
    public string? Profile => null;

    public async Task<int> SeedAsync(SeedContext context, CancellationToken cancellationToken)
    {
        var tags = await sampleTags.GetOrCreateAsync(context, SampleTags.ActivityTagNames, cancellationToken);
        var activities = activityFaker
            .Create(context, Name, tags, context.Volumes.ActivityYears)
            .Generate(context.Volumes.Activities);

        context.Db.Activities.AddRange(activities);
        await context.Db.SaveChangesAsync(cancellationToken);
        return activities.Count;
    }

    public Task<int> ClearAsync(SeedContext context, CancellationToken cancellationToken) =>
        context.AllActivities.ExecuteDeleteAsync(cancellationToken);

    public Task<int> CountAsync(SeedContext context, CancellationToken cancellationToken) =>
        context.AllActivities.CountAsync(cancellationToken);
}
