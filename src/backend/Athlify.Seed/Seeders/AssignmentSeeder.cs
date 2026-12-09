using Athlify.Api.Domain.Activities;
using Athlify.Seed.Core;
using Bogus;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Seed.Seeders;

/// <summary>Assigns an active bicycle and a gadget to the newest activities that have no bicycle; clearing detaches them from every activity.</summary>
public sealed class AssignmentSeeder : ISeeder
{
    public string Name => "assignments";
    public IReadOnlyCollection<string> DependsOn => ["activities", "bikes", "gadgets"];
    public string? Profile => null;

    public string Describe(SeedVolumes volumes) => $"Puts a bicycle and a gadget on up to {volumes.Assignments} of the newest activities that have no bicycle.";

    public async Task<int> SeedAsync(SeedContext context, CancellationToken cancellationToken)
    {
        var activeBikes = await context.Db.Bikes
            .Where(bike => bike.DeactivationDate == null)
            .ToListAsync(cancellationToken);
        var gadgets = await context.Db.Gadgets.ToListAsync(cancellationToken);
        if (activeBikes.Count == 0 || gadgets.Count == 0)
        {
            return 0;
        }

        var activities = await context.Db.Activities
            .Where(activity => activity.BikeId == null)
            .OrderByDescending(activity => activity.Date)
            .Take(context.Volumes.Assignments)
            .ToListAsync(cancellationToken);
        var random = new Randomizer(context.SubSeed(Name));
        foreach (var activity in activities)
        {
            activity.Bike = random.ListItem(activeBikes);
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
            activity.Bike = null;
            activity.BikeId = null;
            activity.Gadgets.Clear();
        }

        await context.Db.SaveChangesAsync(cancellationToken);
        return activities.Count;
    }

    public Task<int> CountAsync(SeedContext context, CancellationToken cancellationToken) =>
        Assigned(context).CountAsync(cancellationToken);

    private static IQueryable<Activity> Assigned(SeedContext context) =>
        context.Db.Activities.Where(activity => activity.BikeId != null || activity.Gadgets.Any());
}
