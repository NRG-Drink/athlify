using Athlify.Model.Bikes;
using Athlify.Model.Tags;
using Athlify.Seed.Core;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Seed.Seeders;

/// <summary>Bicycles from a fixed list; the last one is deactivated. Clearing also removes their maintenance cycles.</summary>
public sealed class BikeSeeder(SampleTags sampleTags) : ISeeder
{
    /// <summary>A bicycle of the list; <c>src/e2e/screenshots/pictures.ts</c> draws one picture per model.</summary>
    private sealed record Sample(string Brand, string Model, string Nickname, string Tag, decimal Price, int AgeInMonths, string Description);

    private static readonly Sample[] Samples =
    [
        new("Canyon", "Ultimate", "Blue Arrow", "Road", 3200m, 30, "Light road bike for long days and climbs."),
        new("Specialized", "Diverge", "Dusty", "Gravel", 2600m, 18, "Gravel bike with wide tyres."),
        new("Gazelle", "Chamonix", "Errand Runner", "Commuter", 1100m, 54, "Commuter with mudguards and a rack."),
        new("Trek", "Domane", "Winter Steed", "Road", 2400m, 42, "Road bike for wet and cold months."),
        new("Scott", "Addict", "Race Day", "Race", 4800m, 12, "Only for events."),
    ];

    public string Name => "bikes";
    public IReadOnlyCollection<string> DependsOn => ["tags"];
    public string? Profile => null;

    public string Describe(SeedVolumes volumes) => $"{volumes.Bikes} bicycles with tags; the last one is deactivated.";

    public async Task<int> SeedAsync(SeedContext context, CancellationToken cancellationToken)
    {
        var tags = await sampleTags.GetOrCreateAsync(context, SampleTags.GarageTagNames, cancellationToken);
        var today = context.ReferenceDate;
        var bikes = Enumerable.Range(0, context.Volumes.Bikes)
            .Select(index => Samples[index % Samples.Length])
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

    public Task<int> ClearAsync(SeedContext context, CancellationToken cancellationToken) =>
        context.Db.Bikes.ExecuteDeleteAsync(cancellationToken);

    public Task<int> CountAsync(SeedContext context, CancellationToken cancellationToken) =>
        context.Db.Bikes.CountAsync(cancellationToken);
}
