using Athlify.Seed.Core;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Seed.Seeders.Help;

/// <summary>The tags of the help site.</summary>
public sealed class HelpTagSeeder(SampleTags sampleTags) : ISeeder
{
    public string Name => "help-tags";
    public IReadOnlyCollection<string> DependsOn => [];
    public string? Profile => HelpProfile.Name;

    public string Describe(SeedVolumes volumes) => "Tags that the activities, bicycles and gadgets of the help carry.";

    public async Task<int> SeedAsync(SeedContext context, CancellationToken cancellationToken)
    {
        var tags = await sampleTags.GetOrCreateAsync(
            context,
            [.. HelpTagNames.Activity, .. HelpTagNames.Garage],
            cancellationToken);
        await context.Db.SaveChangesAsync(cancellationToken);
        return tags.Count;
    }

    public Task<int> ClearAsync(SeedContext context, CancellationToken cancellationToken)
        => context.Db.Tags.ExecuteDeleteAsync(cancellationToken);

    public Task<int> CountAsync(SeedContext context, CancellationToken cancellationToken)
        => context.Db.Tags.CountAsync(cancellationToken);
}
