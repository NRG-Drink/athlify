using Bogus;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Tests.DatabaseSeeds;

[Category("DatabaseSeed")]
[NotInParallel]
[ClassDataSource<DatabaseSeedsFixture>(Shared = SharedType.None)]
public class ActivityGarageSeeds(DatabaseSeedsFixture database)
{
    [Test, Explicit]
    [Arguments(20261126, 40)]
    public async Task AssignsExistingBikesAndGadgetsToActivities(int seed, int numberOfActivities)
    {
        var activeBikes = await database.Context.Bikes
            .Where(bike => bike.DeactivationDate == null)
            .ToListAsync();
        var gadgets = await database.Context.Gadgets.ToListAsync();
        if (activeBikes.Count == 0 || gadgets.Count == 0)
        {
            throw new InvalidOperationException("Insert active bikes and gadgets before assigning them to activities.");
        }

        var activities = await database.Context.Activities
            .Where(activity => activity.BikeId == null)
            .OrderByDescending(activity => activity.Date)
            .Take(numberOfActivities)
            .ToListAsync();
        var random = new Randomizer(seed);
        foreach (var activity in activities)
        {
            activity.Bike = random.ListItem(activeBikes);
            activity.Gadgets.Add(random.ListItem(gadgets));
        }

        await database.Context.SaveChangesAsync();

        var activityIds = activities.Select(activity => activity.Id).ToArray();

        await Assert.That(await database.Context.Activities.CountAsync(
                activity => activityIds.Contains(activity.Id) && activity.BikeId != null))
            .IsEqualTo(activities.Count);
    }

    [Test, Explicit]
    public async Task ClearsActivityBikeAndGadgetAssignments()
    {
        var activities = await database.Context.Activities
            .Include(activity => activity.Gadgets)
            .Where(activity => activity.BikeId != null || activity.Gadgets.Any())
            .ToListAsync();
        foreach (var activity in activities)
        {
            activity.Bike = null;
            activity.Gadgets.Clear();
        }

        await database.Context.SaveChangesAsync();

        await Assert.That(await database.Context.Activities.CountAsync(
                activity => activity.BikeId != null || activity.Gadgets.Any()))
            .IsEqualTo(0);
    }
}
