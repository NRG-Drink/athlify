using Athlify.Api.Domain.Vehicles;
using Athlify.Seed.Core;
using Bogus;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Seed.Seeders;

/// <summary>Bicycles with tags; the last one is deactivated. Clearing also removes their maintenance cycles.</summary>
public sealed class VehicleSeeder(SampleTags sampleTags) : ISeeder
{
    private static readonly string[] Brands = ["Canyon", "Specialized", "Gazelle", "Trek", "Scott"];
    private static readonly string[] Models = ["Ultimate", "Diverge", "Chamonix", "Domane", "Addict"];

    public string Name => "vehicles";
    public IReadOnlyCollection<string> DependsOn => ["tags"];
    public string? Profile => null;

    public async Task<int> SeedAsync(SeedContext context, CancellationToken cancellationToken)
    {
        var tags = await sampleTags.GetOrCreateAsync(context, SampleTags.GarageTagNames, cancellationToken);
        var today = context.ReferenceDate;
        var vehicles = new Faker<Vehicle>()
            .UseSeed(context.SubSeed(Name))
            .RuleFor(vehicle => vehicle.UserId, _ => context.UserId)
            .RuleFor(vehicle => vehicle.Brand, faker => faker.PickRandom(Brands))
            .RuleFor(vehicle => vehicle.Model, faker => faker.PickRandom(Models))
            .RuleFor(vehicle => vehicle.Nickname, faker => faker.Random.Bool(0.7f) ? faker.Name.FirstName() : null)
            .RuleFor(
                vehicle => vehicle.PurchaseDate,
                faker => faker.Random.Bool(0.85f)
                    ? faker.Date.BetweenDateOnly(today.AddYears(-8), today.AddYears(-1))
                    : null)
            .RuleFor(vehicle => vehicle.Description, faker => faker.Lorem.Sentence(4))
            .RuleFor(vehicle => vehicle.Price, faker => Math.Round(faker.Random.Decimal(500, 6000), 2))
            .RuleFor(vehicle => vehicle.Tags, faker => faker.PickRandom(tags, faker.Random.Int(1, 3)).ToList())
            .Generate(context.Volumes.Vehicles);
        vehicles[^1].DeactivationDate = today.AddDays(-30);

        context.Db.Vehicles.AddRange(vehicles);
        await context.Db.SaveChangesAsync(cancellationToken);
        return vehicles.Count;
    }

    public Task<int> ClearAsync(SeedContext context, CancellationToken cancellationToken) =>
        context.Db.Vehicles.ExecuteDeleteAsync(cancellationToken);

    public Task<int> CountAsync(SeedContext context, CancellationToken cancellationToken) =>
        context.Db.Vehicles.CountAsync(cancellationToken);
}
