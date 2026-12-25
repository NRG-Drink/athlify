using Athlify.Model.Bikes;
using Athlify.Model.Tags;
using Athlify.Seed.Core;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Seed.Seeders.Help;

/// <summary>The bicycles of the help site; the last one is deactivated.</summary>
public sealed class HelpBikeSeeder(SampleTags sampleTags) : ISeeder
{
    /// <summary>A bicycle of the list; <c>src/e2e/screenshots/pictures.ts</c> draws one picture per model.</summary>
    private sealed record Sample(string Brand, string Model, string Nickname, string Tag, decimal Price, int AgeInMonths, string Description);

    private static readonly Sample[] Samples =
    [
        new("Canyon", "Ultimate", "Blue Arrow", "Road", 3200m, 30, "Light road bike for long days and climbs."),
        new("Specialized", "Diverge", "Dusty", "Gravel", 2600m, 18, "Gravel bike with wide tyres."),
        new("Gazelle", "Chamonix", "Errand Runner", "Commuter", 1100m, 54, "Commuter with mudguards and a rack."),
    ];

    public string Name => "help-bikes";
    public IReadOnlyCollection<string> DependsOn => ["help-tags"];
    public string? Profile => HelpProfile.Name;

    public string Describe(SeedVolumes volumes) => $"{Samples.Length} bicycles with tags; the last one is deactivated.";

    public async Task<int> SeedAsync(SeedContext context, CancellationToken cancellationToken)
    {
        var tags = await sampleTags.GetOrCreateAsync(context, HelpTagNames.Garage, cancellationToken);
        var today = context.ReferenceDate;
        var bikes = Samples
            .Select(sample => new Bike
            {
                UserId = context.UserId,
                Brand = sample.Brand,
                Model = sample.Model,
                Nickname = sample.Nickname,
                PurchaseDate = today.AddMonths(-sample.AgeInMonths),
                Description = sample.Description,
                Price = sample.Price,
                Tags = tags.Where(tag => tag.NormalizedName == Tag.Normalize(sample.Tag)).ToList(),
            })
            .ToList();
        bikes[^1].DeactivationDate = today.AddDays(-30);

        context.Db.Bikes.AddRange(bikes);
        await context.Db.SaveChangesAsync(cancellationToken);
        return bikes.Count;
    }

    public Task<int> ClearAsync(SeedContext context, CancellationToken cancellationToken)
        => context.Db.Bikes.ExecuteDeleteAsync(cancellationToken);

    public Task<int> CountAsync(SeedContext context, CancellationToken cancellationToken)
        => context.Db.Bikes.CountAsync(cancellationToken);
}
