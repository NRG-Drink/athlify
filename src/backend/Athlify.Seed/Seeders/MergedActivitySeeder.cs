using Athlify.Api.Domain.Activities;
using Athlify.Api.Domain.Common;
using Athlify.Seed.Core;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Seed.Seeders;

/// <summary>Merged activities whose originals follow each other on one day; the originals stay hidden behind the merge.</summary>
public sealed class MergedActivitySeeder(SampleTags sampleTags, SampleTypes sampleTypes, ActivityFaker activityFaker) : ISeeder
{
    public string Name => "merged-activities";
    public IReadOnlyCollection<string> DependsOn => ["tags"];
    public string? Profile => null;

    public string Describe(SeedVolumes volumes) => $"{volumes.Merges} merged activities of {volumes.OriginalsPerMerge} originals each over {volumes.MergeYears} year(s); the originals stay hidden.";

    public async Task<int> SeedAsync(SeedContext context, CancellationToken cancellationToken)
    {
        var tags = await sampleTags.GetOrCreateAsync(context, SampleTags.ActivityTagNames, cancellationToken);
        var types = await sampleTypes.GetActivityTypesAsync(context, cancellationToken);
        var faker = activityFaker.Create(context, Name, tags, types, context.Volumes.MergeYears);
        var merging = new ActivityMerging();
        var merges = new List<Activity>();
        for (var index = 0; index < context.Volumes.Merges; index++)
        {
            var originals = faker.Generate(context.Volumes.OriginalsPerMerge);
            AlignAsOneRide(originals, types[ActivityType.IndoorKey]);
            var merge = merging.Create(originals);
            merge.UserId = context.UserId;
            merges.Add(merge);
        }

        context.Db.Activities.AddRange(merges);
        await context.Db.SaveChangesAsync(cancellationToken);
        return merges.Count;
    }

    public Task<int> ClearAsync(SeedContext context, CancellationToken cancellationToken) =>
        Members(context).ExecuteDeleteAsync(cancellationToken);

    public Task<int> CountAsync(SeedContext context, CancellationToken cancellationToken) =>
        Members(context).CountAsync(activity => activity.Source == Source.Merged, cancellationToken);

    private static IQueryable<Activity> Members(SeedContext context) =>
        context.AllActivities
            .Where(activity => activity.Source == Source.Merged || activity.MergedIntoId != null);

    private static void AlignAsOneRide(List<Activity> originals, ActivityType indoor)
    {
        var first = originals[0];
        var start = first.Date;
        foreach (var original in originals)
        {
            original.Date = start;
            original.Type = first.Type;
            original.TypeId = first.TypeId;
            if (first.Type == indoor)
            {
                original.ElevationGain = null;
                original.Wind = null;
            }

            start = start.AddSeconds(original.Time).AddMinutes(45);
        }
    }
}
