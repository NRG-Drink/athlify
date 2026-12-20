using Athlify.Model.Bikes;
using Athlify.Seed.Core;
using Bogus;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Seed.Seeders;

/// <summary>One distance-based maintenance cycle per bicycle and per gadget of the user.</summary>
public sealed class MaintenanceCycleSeeder : ISeeder
{
    private static readonly string[] BikeCycles = ["Chain service", "Brake pads", "Full service"];
    private static readonly string[] GadgetCycles = ["Check and clean", "Replacement"];

    public string Name => "maintenance-cycles";
    public IReadOnlyCollection<string> DependsOn => ["bikes", "gadgets"];
    public string? Profile => null;

    public string Describe(SeedVolumes volumes) => "One maintenance cycle per bicycle and per gadget.";

    public async Task<int> SeedAsync(SeedContext context, CancellationToken cancellationToken)
    {
        var bikes = await context.Db.Bikes.OrderBy(bike => bike.Id).ToListAsync(cancellationToken);
        var gadgets = await context.Db.Gadgets.OrderBy(gadget => gadget.Id).ToListAsync(cancellationToken);
        var today = context.ReferenceDate;
        var cycles = new Faker<MaintenanceCycle>()
            .UseSeed(context.SubSeed(Name))
            .RuleFor(cycle => cycle.UserId, _ => context.UserId)
            .RuleFor(cycle => cycle.IntervalDistance, faker => faker.Random.Int(2, 8) * 500)
            .RuleFor(
                cycle => cycle.LastServiceDate,
                faker => faker.Random.Bool(0.85f) ? faker.Date.BetweenDateOnly(today.AddYears(-1), today) : null)
            .Generate(bikes.Count + gadgets.Count);
        foreach (var (cycle, bike) in cycles.Zip(bikes))
        {
            cycle.Bike = bike;
            cycle.Name = BikeCycles[bikes.IndexOf(bike) % BikeCycles.Length];
        }

        foreach (var (cycle, gadget) in cycles.Skip(bikes.Count).Zip(gadgets))
        {
            cycle.Gadget = gadget;
            cycle.Name = GadgetCycles[gadgets.IndexOf(gadget) % GadgetCycles.Length];
        }

        context.Db.MaintenanceCycles.AddRange(cycles);
        await context.Db.SaveChangesAsync(cancellationToken);
        return cycles.Count;
    }

    public Task<int> ClearAsync(SeedContext context, CancellationToken cancellationToken) =>
        context.Db.MaintenanceCycles.ExecuteDeleteAsync(cancellationToken);

    public Task<int> CountAsync(SeedContext context, CancellationToken cancellationToken) =>
        context.Db.MaintenanceCycles.CountAsync(cancellationToken);
}
