using Athlify.Api.Domain.Gadgets;
using Athlify.Seed.Core;
using Bogus;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Seed.Seeders;

/// <summary>Gadgets with tags, each used on one or two of the user's bicycles. Clearing also removes their maintenance cycles.</summary>
public sealed class GadgetSeeder(SampleTags sampleTags) : ISeeder
{
    private static readonly string[] Brands = ["Garmin", "Wahoo", "Giro", "KMC", "Continental"];
    private static readonly string[] Models = ["Computer", "Heart-rate sensor", "Helmet", "Chain", "Tyres"];

    public string Name => "gadgets";
    public IReadOnlyCollection<string> DependsOn => ["tags", "bikes"];
    public string? Profile => null;

    public string Describe(SeedVolumes volumes) => $"{volumes.Gadgets} gadgets, each used on one or two bicycles.";

    public async Task<int> SeedAsync(SeedContext context, CancellationToken cancellationToken)
    {
        var tags = await sampleTags.GetOrCreateAsync(context, SampleTags.GarageTagNames, cancellationToken);
        var bikes = await context.Db.Bikes.ToListAsync(cancellationToken);
        var today = context.ReferenceDate;
        var gadgets = new Faker<Gadget>()
            .UseSeed(context.SubSeed(Name))
            .RuleFor(gadget => gadget.UserId, _ => context.UserId)
            .RuleFor(gadget => gadget.Brand, faker => faker.PickRandom(Brands))
            .RuleFor(gadget => gadget.Model, faker => faker.PickRandom(Models))
            .RuleFor(gadget => gadget.Nickname, faker => faker.Random.Bool(0.3f) ? faker.Name.FirstName() : null)
            .RuleFor(
                gadget => gadget.PurchaseDate,
                faker => faker.Random.Bool(0.85f) ? faker.Date.BetweenDateOnly(today.AddYears(-4), today) : null)
            .RuleFor(gadget => gadget.Description, faker => faker.Lorem.Sentence(4))
            .RuleFor(gadget => gadget.Price, faker => Math.Round(faker.Random.Decimal(20, 500), 2))
            .RuleFor(gadget => gadget.Tags, faker => faker.PickRandom(tags, faker.Random.Int(1, 2)).ToList())
            .RuleFor(
                gadget => gadget.Bikes,
                faker => bikes.Count == 0
                    ? []
                    : faker.PickRandom(bikes, Math.Min(faker.Random.Int(1, 2), bikes.Count)).ToList())
            .Generate(context.Volumes.Gadgets);

        context.Db.Gadgets.AddRange(gadgets);
        await context.Db.SaveChangesAsync(cancellationToken);
        return gadgets.Count;
    }

    public Task<int> ClearAsync(SeedContext context, CancellationToken cancellationToken) =>
        context.Db.Gadgets.ExecuteDeleteAsync(cancellationToken);

    public Task<int> CountAsync(SeedContext context, CancellationToken cancellationToken) =>
        context.Db.Gadgets.CountAsync(cancellationToken);
}
