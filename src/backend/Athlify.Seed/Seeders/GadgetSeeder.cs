using Athlify.Model.Gadgets;
using Athlify.Model.Tags;
using Athlify.Seed.Core;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Seed.Seeders;

/// <summary>Gadgets from a fixed list, each mounted on one of the user's bicycles. Clearing also removes their maintenance cycles.</summary>
public sealed class GadgetSeeder(SampleTags sampleTags) : ISeeder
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
        new("Continental", "Tyres", "Gravel", 95m, 6, "Puncture-resistant pair."),
        new("KMC", "Chain", "Road", 45m, 4, "Spare chain."),
        new("Topeak", "Saddle bag", "Gravel", 40m, 24, "Tube, levers and a multi-tool."),
        new("Lezyne", "Mini pump", "Commuter", 35m, 33, "Fits in a jersey pocket."),
        new("Garmin", "Radar tail light", "Road", 190m, 11, "Warns of cars from behind."),
    ];

    public string Name => "gadgets";
    public IReadOnlyCollection<string> DependsOn => ["tags", "bikes"];
    public string? Profile => null;

    public string Describe(SeedVolumes volumes) => $"{volumes.Gadgets} gadgets, each used on one bicycle.";

    public async Task<int> SeedAsync(SeedContext context, CancellationToken cancellationToken)
    {
        var tags = await sampleTags.GetOrCreateAsync(context, SampleTags.GarageTagNames, cancellationToken);
        var bikes = await context.Db.Bikes.OrderBy(bike => bike.Id).ToListAsync(cancellationToken);
        var today = context.ReferenceDate;
        var gadgets = Enumerable.Range(0, context.Volumes.Gadgets)
            .Select(index => (Sample: Samples[index % Samples.Length], Index: index))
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

    public Task<int> ClearAsync(SeedContext context, CancellationToken cancellationToken) =>
        context.Db.Gadgets.ExecuteDeleteAsync(cancellationToken);

    public Task<int> CountAsync(SeedContext context, CancellationToken cancellationToken) =>
        context.Db.Gadgets.CountAsync(cancellationToken);
}
