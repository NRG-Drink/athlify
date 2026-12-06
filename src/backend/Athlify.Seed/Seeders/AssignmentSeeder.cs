using Athlify.Api.Domain.Activities;
using Athlify.Seed.Core;
using Bogus;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Seed.Seeders;

/// <summary>Assigns an active bicycle and a gadget to the newest activities that have no bicycle; clearing detaches them from every activity.</summary>
public sealed class AssignmentSeeder : ISeeder
{
    public string Name => "assignments";
    public IReadOnlyCollection<string> DependsOn => ["activities", "vehicles", "gadgets"];
    public string? Profile => null;

    public async Task<int> SeedAsync(SeedContext context, CancellationToken cancellationToken)
    {
        var activeVehicles = await context.Db.Vehicles
            .Where(vehicle => vehicle.DeactivationDate == null)
            .ToListAsync(cancellationToken);
        var gadgets = await context.Db.Gadgets.ToListAsync(cancellationToken);
        if (activeVehicles.Count == 0 || gadgets.Count == 0)
        {
            return 0;
        }

        var activities = await context.Db.Activities
            .Where(activity => activity.VehicleId == null)
            .OrderByDescending(activity => activity.Date)
            .Take(context.Volumes.Assignments)
            .ToListAsync(cancellationToken);
        var random = new Randomizer(context.SubSeed(Name));
        foreach (var activity in activities)
        {
            activity.Vehicle = random.ListItem(activeVehicles);
            activity.Gadgets.Add(random.ListItem(gadgets));
        }

        await context.Db.SaveChangesAsync(cancellationToken);
        return activities.Count;
    }

    public async Task<int> ClearAsync(SeedContext context, CancellationToken cancellationToken)
    {
        var activities = await Assigned(context).Include(activity => activity.Gadgets).ToListAsync(cancellationToken);
        foreach (var activity in activities)
        {
            activity.Vehicle = null;
            activity.VehicleId = null;
            activity.Gadgets.Clear();
        }

        await context.Db.SaveChangesAsync(cancellationToken);
        return activities.Count;
    }

    public Task<int> CountAsync(SeedContext context, CancellationToken cancellationToken) =>
        Assigned(context).CountAsync(cancellationToken);

    private static IQueryable<Activity> Assigned(SeedContext context) =>
        context.Db.Activities.Where(activity => activity.VehicleId != null || activity.Gadgets.Any());
}
