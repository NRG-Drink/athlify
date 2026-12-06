using Athlify.Api.Domain.Tags;
using Athlify.Seed.Core;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Seed.Seeders;

/// <summary>Finds or creates the sample tags, so that tags the user already has are reused and never duplicated.</summary>
public sealed class SampleTags
{
    public static readonly string[] ActivityTagNames = ["endurance", "intervals", "commute", "hills"];
    public static readonly string[] GarageTagNames = ["road", "gravel", "commuter", "race"];

    public async Task<List<Tag>> GetOrCreateAsync(
        SeedContext context,
        IReadOnlyCollection<string> names,
        CancellationToken cancellationToken)
    {
        var normalizedNames = names.Select(Tag.Normalize).ToList();
        var tags = await context.Db.Tags
            .Where(tag => normalizedNames.Contains(tag.NormalizedName))
            .ToListAsync(cancellationToken);

        foreach (var name in names.Where(name => tags.All(tag => tag.NormalizedName != Tag.Normalize(name))))
        {
            var tag = new Tag { UserId = context.UserId, Name = name, NormalizedName = Tag.Normalize(name) };
            context.Db.Tags.Add(tag);
            tags.Add(tag);
        }

        return tags;
    }
}
