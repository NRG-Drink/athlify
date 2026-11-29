using Athlify.Api.Domain.Gadgets;
using Athlify.Api.Domain.Tags;
using Athlify.Api.Domain.Vehicles;
using Bogus;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Tests.DatabaseSeeds;

[Category("DatabaseSeed")]
[NotInParallel]
[ClassDataSource<DatabaseSeedsFixture>(Shared = SharedType.None)]
public class GarageSeeds(DatabaseSeedsFixture database)
{
    private static readonly string[] TagNames = ["road", "gravel", "commuter", "race"];
    private static readonly string[] VehicleBrands = ["Canyon", "Specialized", "Gazelle", "Trek", "Scott"];
    private static readonly string[] VehicleModels = ["Ultimate", "Diverge", "Chamonix", "Domane", "Addict"];
    private static readonly string[] GadgetBrands = ["Garmin", "Wahoo", "Giro", "KMC", "Continental"];
    private static readonly string[] GadgetModels = ["Computer", "Heart-rate sensor", "Helmet", "Chain", "Tyres"];
    private static readonly string[] CycleNames = ["Chain service", "Brake pads", "Annual inspection", "Battery"];

    [Test, Explicit]
    [Arguments(20261126, 3, 5, 40)]
    public async Task InsertsRandomGarage(int seed, int numberOfVehicles, int numberOfGadgets, int numberOfActivities)
    {
        if (numberOfVehicles < 2)
        {
            throw new ArgumentOutOfRangeException(nameof(numberOfVehicles), "At least two bicycles must be inserted.");
        }

        if (numberOfGadgets < 1)
        {
            throw new ArgumentOutOfRangeException(nameof(numberOfGadgets), "At least one gadget must be inserted.");
        }

        var tags = await GetOrCreateTagsAsync();
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var vehicleFaker = new Faker<Vehicle>()
            .UseSeed(seed)
            .RuleFor(vehicle => vehicle.UserId, _ => database.OwnerUserId)
            .RuleFor(vehicle => vehicle.Brand, faker => faker.PickRandom(VehicleBrands))
            .RuleFor(vehicle => vehicle.Model, faker => faker.PickRandom(VehicleModels))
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

        var gadgetFaker = new Faker<Gadget>()
            .UseSeed(seed)
            .RuleFor(gadget => gadget.UserId, _ => database.OwnerUserId)
            .RuleFor(gadget => gadget.Brand, faker => faker.PickRandom(GadgetBrands))
            .RuleFor(gadget => gadget.Model, faker => faker.PickRandom(GadgetModels))
            .RuleFor(gadget => gadget.Nickname, faker => faker.Random.Bool(0.3f) ? faker.Name.FirstName() : null)
            .RuleFor(
                gadget => gadget.PurchaseDate,
                faker => faker.Random.Bool(0.85f) ? faker.Date.BetweenDateOnly(today.AddYears(-4), today) : null)
            .RuleFor(gadget => gadget.Description, faker => faker.Lorem.Sentence(4))
            .RuleFor(gadget => gadget.Price, faker => Math.Round(faker.Random.Decimal(20, 500), 2))
            .RuleFor(gadget => gadget.Tags, faker => faker.PickRandom(tags, faker.Random.Int(1, 2)).ToList())
            .RuleFor(gadget => gadget.Vehicles, faker => faker.PickRandom(vehicles, faker.Random.Int(1, 2)).ToList());
        var gadgets = gadgetFaker.Generate(numberOfGadgets);

        var cycleFaker = new Faker<MaintenanceCycle>()
            .UseSeed(seed)
            .RuleFor(cycle => cycle.UserId, _ => database.OwnerUserId)
            .RuleFor(cycle => cycle.Name, faker => faker.PickRandom(CycleNames))
            .RuleFor(cycle => cycle.IntervalDistance, faker => faker.Random.Bool() ? faker.Random.Int(1, 8) * 500 : null)
            .RuleFor(
                cycle => cycle.IntervalDays,
                (faker, cycle) => cycle.IntervalDistance is null || faker.Random.Bool() ? faker.Random.Int(90, 365) : null)
            .RuleFor(
                cycle => cycle.LastServiceDate,
                faker => faker.Random.Bool(0.85f) ? faker.Date.BetweenDateOnly(today.AddYears(-1), today) : null);
        var cycles = cycleFaker.Generate(numberOfVehicles + numberOfGadgets);
        foreach (var (cycle, vehicle) in cycles.Zip(vehicles))
        {
            cycle.Vehicle = vehicle;
        }

        foreach (var (cycle, gadget) in cycles.Skip(numberOfVehicles).Zip(gadgets))
        {
            cycle.Gadget = gadget;
        }

        var activities = await database.Context.Activities
            .Where(activity => activity.VehicleId == null)
            .OrderByDescending(activity => activity.Date)
            .Take(numberOfActivities)
            .ToListAsync();
        var random = new Randomizer(seed);
        var activeVehicles = vehicles.SkipLast(1).ToList();
        foreach (var activity in activities)
        {
            activity.Vehicle = random.ListItem(activeVehicles);
            activity.Gadgets.Add(random.ListItem(gadgets));
        }

        database.Context.Vehicles.AddRange(vehicles);
        database.Context.Gadgets.AddRange(gadgets);
        database.Context.MaintenanceCycles.AddRange(cycles);
        await database.Context.SaveChangesAsync();

        var vehicleIds = vehicles.Select(vehicle => vehicle.Id).ToArray();
        var persistedVehicles = await database.Context.Vehicles
            .AsNoTracking()
            .Where(vehicle => vehicleIds.Contains(vehicle.Id))
            .ToListAsync();
        var gadgetIds = gadgets.Select(gadget => gadget.Id).ToArray();
        var cycleIds = cycles.Select(cycle => cycle.Id).ToArray();
        var activityIds = activities.Select(activity => activity.Id).ToArray();

        await Assert.That(persistedVehicles.Count).IsEqualTo(numberOfVehicles);
        await Assert.That(persistedVehicles.Count(vehicle => vehicle.DeactivationDate is not null)).IsEqualTo(1);
        await Assert.That(await database.Context.Gadgets.CountAsync(gadget => gadgetIds.Contains(gadget.Id)))
            .IsEqualTo(numberOfGadgets);
        await Assert.That(await database.Context.MaintenanceCycles.CountAsync(cycle => cycleIds.Contains(cycle.Id)))
            .IsEqualTo(numberOfVehicles + numberOfGadgets);
        await Assert.That(await database.Context.Activities.CountAsync(
                activity => activityIds.Contains(activity.Id) && activity.VehicleId != null))
            .IsEqualTo(activities.Count);
    }

    [Test, Explicit]
    public async Task ClearsGarage()
    {
        await database.Context.MaintenanceCycles.ExecuteDeleteAsync();
        await database.Context.Gadgets.ExecuteDeleteAsync();
        await database.Context.Vehicles.ExecuteDeleteAsync();

        await Assert.That(await database.Context.MaintenanceCycles.CountAsync()).IsEqualTo(0);
        await Assert.That(await database.Context.Gadgets.CountAsync()).IsEqualTo(0);
        await Assert.That(await database.Context.Vehicles.CountAsync()).IsEqualTo(0);
    }

    private async Task<List<Tag>> GetOrCreateTagsAsync()
    {
        var normalizedNames = TagNames.Select(Tag.Normalize).ToList();
        var tags = await database.Context.Tags
            .Where(tag => normalizedNames.Contains(tag.NormalizedName))
            .ToListAsync();

        foreach (var name in TagNames.Where(name => tags.All(tag => tag.NormalizedName != Tag.Normalize(name))))
        {
            var tag = new Tag { UserId = database.OwnerUserId, Name = name, NormalizedName = Tag.Normalize(name) };
            database.Context.Tags.Add(tag);
            tags.Add(tag);
        }

        return tags;
    }
}
