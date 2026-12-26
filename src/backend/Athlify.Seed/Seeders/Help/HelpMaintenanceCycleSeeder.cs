using Athlify.Model.Bikes;
using Athlify.Seed.Core;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Seed.Seeders.Help;

/// <summary>Maintenance cycles by distance only, because days would depend on the clock of the server and change the pictures.</summary>
public sealed class HelpMaintenanceCycleSeeder(HelpSeason season) : ISeeder
{
    /// <summary>A cycle of a bicycle or gadget model; the last service lies on the Friday of a week before the race.</summary>
    private sealed record Sample(string Name, string Model, double IntervalDistance, int ServiceWeek);

    private static readonly Sample[] Samples =
    [
        new("Wax the chain", "Ultimate", 300, 2),
        new("Replace the chain", "Ultimate", 3000, 8),
        new("Brake pads", "Diverge", 650, 21),
        new("Tubeless sealant", "Diverge", 500, 10),
        new("Charge the lights", "Light set", 700, 4),
    ];

    private const int Friday = 4;

    public string Name => "help-maintenance-cycles";
    public IReadOnlyCollection<string> DependsOn => ["help-bikes", "help-gadgets"];
    public string? Profile => HelpProfile.Name;

    public string Describe(SeedVolumes volumes) => "Maintenance cycles in different states for the pictures of the help. Same for every size.";

    public async Task<int> SeedAsync(SeedContext context, CancellationToken cancellationToken)
    {
        var bikes = await context.Db.Bikes.ToListAsync(cancellationToken);
        var gadgets = await context.Db.Gadgets.ToListAsync(cancellationToken);
        var cycles = Samples
            .Select(sample => new MaintenanceCycle
            {
                UserId = context.UserId,
                Name = sample.Name,
                Bike = bikes.Find(bike => bike.Model == sample.Model),
                Gadget = gadgets.Find(gadget => gadget.Model == sample.Model),
                IntervalDistance = sample.IntervalDistance,
                LastServiceDate = season.Day(context.ReferenceDate, sample.ServiceWeek, Friday),
            })
            .Where(cycle => cycle.Bike is not null || cycle.Gadget is not null)
            .ToList();

        context.Db.MaintenanceCycles.AddRange(cycles);
        await context.Db.SaveChangesAsync(cancellationToken);
        return cycles.Count;
    }

    public Task<int> ClearAsync(SeedContext context, CancellationToken cancellationToken)
        => context.Db.MaintenanceCycles.ExecuteDeleteAsync(cancellationToken);

    public Task<int> CountAsync(SeedContext context, CancellationToken cancellationToken)
        => context.Db.MaintenanceCycles.CountAsync(cancellationToken);
}
