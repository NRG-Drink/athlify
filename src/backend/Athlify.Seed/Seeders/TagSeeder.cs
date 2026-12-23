using Athlify.Seed.Core;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Seed.Seeders;

/// <summary>Tags used by the sample data.</summary>
public sealed class TagSeeder(SampleTags sampleTags) : ISeeder
{
    public string Name => "tags";
    public IReadOnlyCollection<string> DependsOn => [];
    public string? Profile => null;

    public string Describe(SeedVolumes volumes) => "Tags that the sample activities, bicycles and gadgets carry.";

    public async Task<int> SeedAsync(SeedContext context, CancellationToken cancellationToken)
    {
        var tags = await sampleTags.GetOrCreateAsync(
            context,
            [.. SampleTags.ActivityTagNames, .. SampleTags.GarageTagNames],
            cancellationToken);
        await context.Db.SaveChangesAsync(cancellationToken);
        return tags.Count;
    }

    public Task<int> ClearAsync(SeedContext context, CancellationToken cancellationToken)
        => context.Db.Tags.ExecuteDeleteAsync(cancellationToken);

    public Task<int> CountAsync(SeedContext context, CancellationToken cancellationToken)
        => context.Db.Tags.CountAsync(cancellationToken);
}
