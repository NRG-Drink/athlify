namespace Athlify.Api.Tests.DatabaseSeeds;

[Category("DatabaseSeed")]
[NotInParallel]
[ClassDataSource<DatabaseSeedsFixture>(Shared = SharedType.None)]
public class GarageSeeds(DatabaseSeedsFixture database)
{
    [Test, Explicit]
    [Arguments(20261126, 3, 5, 40)]
    public async Task InsertsRandomGarage(int seed, int numberOfBikes, int numberOfGadgets, int numberOfActivities)
    {
        await new BikeSeeds(database).InsertsRandomBikes(seed, numberOfBikes);
        await new GadgetSeeds(database).InsertsRandomGadgets(seed, numberOfGadgets);
        await new MaintenanceCycleSeeds(database).InsertsRandomMaintenanceCyclesForExistingBikesAndGadgets(seed);
        await new ActivityGarageSeeds(database).AssignsExistingBikesAndGadgetsToActivities(seed, numberOfActivities);
    }

    [Test, Explicit]
    public async Task ClearsGarage()
    {
        await new ActivityGarageSeeds(database).ClearsActivityBikeAndGadgetAssignments();
        await new MaintenanceCycleSeeds(database).ClearsMaintenanceCycles();
        await new GadgetSeeds(database).ClearsGadgets();
        await new BikeSeeds(database).ClearsBikes();
    }
}
