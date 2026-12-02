using Athlify.Api.Domain.Vehicles;
using Bogus;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Tests.DatabaseSeeds;

[Category("DatabaseSeed")]
[NotInParallel]
[ClassDataSource<DatabaseSeedsFixture>(Shared = SharedType.None)]
public class VehicleSeeds(DatabaseSeedsFixture database)
{
    private static readonly string[] Brands = ["Canyon", "Specialized", "Gazelle", "Trek", "Scott"];
    private static readonly string[] Models = ["Ultimate", "Diverge", "Chamonix", "Domane", "Addict"];

    [Test, Explicit]
    [Arguments(20261126, 3)]
    public async Task InsertsRandomVehicles(int seed, int numberOfVehicles)
    {
        if (numberOfVehicles < 2)
        {
            throw new ArgumentOutOfRangeException(nameof(numberOfVehicles), "At least two bicycles must be inserted.");
        }

        var tags = await new GarageTagSeeder(database).GetOrCreateTagsAsync();
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var vehicleFaker = new Faker<Vehicle>()
            .UseSeed(seed)
            .RuleFor(vehicle => vehicle.UserId, _ => database.OwnerUserId)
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
            .RuleFor(vehicle => vehicle.Tags, faker => faker.PickRandom(tags, faker.Random.Int(1, 3)).ToList());
        var vehicles = vehicleFaker.Generate(numberOfVehicles);
        vehicles[^1].DeactivationDate = today.AddDays(-30);

        database.Context.Vehicles.AddRange(vehicles);
        await database.Context.SaveChangesAsync();

        var vehicleIds = vehicles.Select(vehicle => vehicle.Id).ToArray();
        var persistedVehicles = await database.Context.Vehicles
            .AsNoTracking()
            .Where(vehicle => vehicleIds.Contains(vehicle.Id))
            .ToListAsync();

        await Assert.That(persistedVehicles.Count).IsEqualTo(numberOfVehicles);
        await Assert.That(persistedVehicles.Count(vehicle => vehicle.DeactivationDate is not null)).IsEqualTo(1);
    }

    [Test, Explicit]
    public async Task ClearsVehicles()
    {
        await database.Context.Vehicles.ExecuteDeleteAsync();

        await Assert.That(await database.Context.Vehicles.CountAsync()).IsEqualTo(0);
    }
}
