using Athlify.Api.Domain.Bikes;
using Athlify.Seed.Core;
using Bogus;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Seed.Seeders;

/// <summary>Bicycles with tags; the last one is deactivated. Clearing also removes their maintenance cycles.</summary>
public sealed class BikeSeeder(SampleTags sampleTags) : ISeeder
{
    private static readonly string[] Brands = ["Canyon", "Specialized", "Gazelle", "Trek", "Scott"];
    private static readonly string[] Models = ["Ultimate", "Diverge", "Chamonix", "Domane", "Addict"];

    public string Name => "bikes";
    public IReadOnlyCollection<string> DependsOn => ["tags"];
    public string? Profile => null;

    public string Describe(SeedVolumes volumes) => $"{volumes.Bikes} bicycles with tags; the last one is deactivated.";

    public async Task<int> SeedAsync(SeedContext context, CancellationToken cancellationToken)
    {
        var tags = await sampleTags.GetOrCreateAsync(context, SampleTags.GarageTagNames, cancellationToken);
        var today = context.ReferenceDate;
        var bikes = new Faker<Bike>()
            .UseSeed(context.SubSeed(Name))
            .RuleFor(bike => bike.UserId, _ => context.UserId)
            .RuleFor(bike => bike.Brand, faker => faker.PickRandom(Brands))
            .RuleFor(bike => bike.Model, faker => faker.PickRandom(Models))
            .RuleFor(bike => bike.Nickname, faker => faker.Random.Bool(0.7f) ? faker.Name.FirstName() : null)
            .RuleFor(
                bike => bike.PurchaseDate,
                faker => faker.Random.Bool(0.85f)
                    ? faker.Date.BetweenDateOnly(today.AddYears(-8), today.AddYears(-1))
                    : null)
            .RuleFor(bike => bike.Description, faker => faker.Lorem.Sentence(4))
            .RuleFor(bike => bike.Price, faker => Math.Round(faker.Random.Decimal(500, 6000), 2))
            .RuleFor(bike => bike.Tags, faker => faker.PickRandom(tags, faker.Random.Int(1, 3)).ToList())
            .Generate(context.Volumes.Bikes);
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
