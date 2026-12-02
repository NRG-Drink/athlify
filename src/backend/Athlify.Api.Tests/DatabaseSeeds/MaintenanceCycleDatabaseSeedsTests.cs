using Athlify.Api.Domain.Vehicles;
using Bogus;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Tests.DatabaseSeeds;

[Category("DatabaseSeed")]
[NotInParallel]
[ClassDataSource<DatabaseSeedsFixture>(Shared = SharedType.None)]
public class MaintenanceCycleSeeds(DatabaseSeedsFixture database)
{
    private static readonly string[] Names = ["Chain service", "Brake pads", "Annual inspection", "Battery"];

    [Test, Explicit]
    [Arguments(20261126)]
    public async Task InsertsRandomMaintenanceCyclesForExistingVehiclesAndGadgets(int seed)
    {
        var vehicles = await database.Context.Vehicles.ToListAsync();
        var gadgets = await database.Context.Gadgets.ToListAsync();
        var numberOfCycles = vehicles.Count + gadgets.Count;
        if (numberOfCycles == 0)
        {
            throw new InvalidOperationException("Insert vehicles or gadgets before inserting maintenance cycles.");
        }

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var cycleFaker = new Faker<MaintenanceCycle>()
            .UseSeed(seed)
            .RuleFor(cycle => cycle.UserId, _ => database.OwnerUserId)
            .RuleFor(cycle => cycle.Name, faker => faker.PickRandom(Names))
            .RuleFor(cycle => cycle.IntervalDistance, faker => faker.Random.Bool() ? faker.Random.Int(1, 8) * 500 : null)
            .RuleFor(
                cycle => cycle.IntervalDays,
                (faker, cycle) => cycle.IntervalDistance is null || faker.Random.Bool() ? faker.Random.Int(90, 365) : null)
            .RuleFor(
                cycle => cycle.LastServiceDate,
                faker => faker.Random.Bool(0.85f) ? faker.Date.BetweenDateOnly(today.AddYears(-1), today) : null);
        var cycles = cycleFaker.Generate(numberOfCycles);
        foreach (var (cycle, vehicle) in cycles.Zip(vehicles))
        {
            cycle.Vehicle = vehicle;
        }

        foreach (var (cycle, gadget) in cycles.Skip(vehicles.Count).Zip(gadgets))
        {
            cycle.Gadget = gadget;
        }

        database.Context.MaintenanceCycles.AddRange(cycles);
        await database.Context.SaveChangesAsync();

        var cycleIds = cycles.Select(cycle => cycle.Id).ToArray();

        await Assert.That(await database.Context.MaintenanceCycles.CountAsync(cycle => cycleIds.Contains(cycle.Id)))
            .IsEqualTo(numberOfCycles);
    }

    [Test, Explicit]
    public async Task ClearsMaintenanceCycles()
    {
        await database.Context.MaintenanceCycles.ExecuteDeleteAsync();

        await Assert.That(await database.Context.MaintenanceCycles.CountAsync()).IsEqualTo(0);
    }
}
