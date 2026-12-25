using Athlify.Model.Gadgets;
using Athlify.Model.Tags;
using Athlify.Seed.Core;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Seed.Seeders.Help;

/// <summary>The gadgets of the help site, each mounted on one bicycle.</summary>
public sealed class HelpGadgetSeeder(SampleTags sampleTags) : ISeeder
{
    /// <summary>A gadget of the list; <c>src/e2e/screenshots/pictures.ts</c> draws one picture per model.</summary>
    private sealed record Sample(string Brand, string Model, string Tag, decimal Price, int AgeInMonths, string Description);

    private static readonly Sample[] Samples =
    [
        new("Garmin", "Edge bike computer", "Road", 380m, 20, "Navigation and ride recording."),
        new("Wahoo", "Heart-rate strap", "Race", 80m, 28, "Chest strap for training."),
        new("Giro", "Helmet", "Road", 160m, 14, "Everyday helmet."),
        new("Lezyne", "Light set", "Commuter", 90m, 9, "Front and rear lights."),
        new("Favero", "Power-meter pedals", "Race", 450m, 16, "Power on both sides."),
    ];

    public string Name => "help-gadgets";
    public IReadOnlyCollection<string> DependsOn => ["help-tags", "help-bikes"];
    public string? Profile => HelpProfile.Name;

    public string Describe(SeedVolumes volumes) => $"{Samples.Length} gadgets, each used on one bicycle.";

    public async Task<int> SeedAsync(SeedContext context, CancellationToken cancellationToken)
    {
        var tags = await sampleTags.GetOrCreateAsync(context, HelpTagNames.Garage, cancellationToken);
        var bikes = await context.Db.Bikes.OrderBy(bike => bike.Id).ToListAsync(cancellationToken);
        var today = context.ReferenceDate;
        var gadgets = Samples
            .Select((sample, index) => (Sample: sample, Index: index))
            .Select(entry => new Gadget
            {
                UserId = context.UserId,
                Brand = entry.Sample.Brand,
                Model = entry.Sample.Model,
                PurchaseDate = today.AddMonths(-entry.Sample.AgeInMonths),
                Description = entry.Sample.Description,
                Price = entry.Sample.Price,
                Tags = tags.Where(tag => tag.NormalizedName == Tag.Normalize(entry.Sample.Tag)).ToList(),
                Bikes = bikes.Count == 0 ? [] : [bikes[entry.Index % bikes.Count]],
            })
            .ToList();

        context.Db.Gadgets.AddRange(gadgets);
        await context.Db.SaveChangesAsync(cancellationToken);
        return gadgets.Count;
    }

    public Task<int> ClearAsync(SeedContext context, CancellationToken cancellationToken)
        => context.Db.Gadgets.ExecuteDeleteAsync(cancellationToken);

    public Task<int> CountAsync(SeedContext context, CancellationToken cancellationToken)
        => context.Db.Gadgets.CountAsync(cancellationToken);
}
