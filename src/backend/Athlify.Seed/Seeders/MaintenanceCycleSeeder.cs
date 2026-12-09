using Athlify.Api.Domain.Bikes;
using Athlify.Seed.Core;
using Bogus;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Seed.Seeders;

/// <summary>One maintenance cycle per bicycle and per gadget of the user.</summary>
public sealed class MaintenanceCycleSeeder : ISeeder
{
    private static readonly string[] Names = ["Chain service", "Brake pads", "Annual inspection", "Battery"];

    public string Name => "maintenance-cycles";
    public IReadOnlyCollection<string> DependsOn => ["bikes", "gadgets"];
    public string? Profile => null;

    public string Describe(SeedVolumes volumes) => "One maintenance cycle per bicycle and per gadget.";

    public async Task<int> SeedAsync(SeedContext context, CancellationToken cancellationToken)
    {
        var bikes = await context.Db.Bikes.ToListAsync(cancellationToken);
        var gadgets = await context.Db.Gadgets.ToListAsync(cancellationToken);
        var today = context.ReferenceDate;
        var cycles = new Faker<MaintenanceCycle>()
            .UseSeed(context.SubSeed(Name))
            .RuleFor(cycle => cycle.UserId, _ => context.UserId)
            .RuleFor(cycle => cycle.Name, faker => faker.PickRandom(Names))
            .RuleFor(cycle => cycle.IntervalDistance, faker => faker.Random.Bool() ? faker.Random.Int(1, 8) * 500 : null)
            .RuleFor(
                cycle => cycle.IntervalDays,
                (faker, cycle) => cycle.IntervalDistance is null || faker.Random.Bool() ? faker.Random.Int(90, 365) : null)
            .RuleFor(
                cycle => cycle.LastServiceDate,
                faker => faker.Random.Bool(0.85f) ? faker.Date.BetweenDateOnly(today.AddYears(-1), today) : null)
            .Generate(bikes.Count + gadgets.Count);
        foreach (var (cycle, bike) in cycles.Zip(bikes))
        {
            cycle.Bike = bike;
        }

        foreach (var (cycle, gadget) in cycles.Skip(bikes.Count).Zip(gadgets))
        {
            cycle.Gadget = gadget;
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
