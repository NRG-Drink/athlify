namespace Athlify.Api.Tests.DatabaseSeeds;

[Category("DatabaseSeed")]
[NotInParallel]
[ClassDataSource<DatabaseSeedsFixture>(Shared = SharedType.None)]
public class GarageSeeds(DatabaseSeedsFixture database)
{
    [Test, Explicit]
    [Arguments(20261126, 3, 5, 40)]
    public async Task InsertsRandomGarage(int seed, int numberOfVehicles, int numberOfGadgets, int numberOfActivities)
    {
        await new VehicleSeeds(database).InsertsRandomVehicles(seed, numberOfVehicles);
        await new GadgetSeeds(database).InsertsRandomGadgets(seed, numberOfGadgets);
        await new MaintenanceCycleSeeds(database).InsertsRandomMaintenanceCyclesForExistingVehiclesAndGadgets(seed);
        await new ActivityGarageSeeds(database).AssignsExistingVehiclesAndGadgetsToActivities(seed, numberOfActivities);
    }

    [Test, Explicit]
    public async Task ClearsGarage()
    {
        await new ActivityGarageSeeds(database).ClearsActivityVehicleAndGadgetAssignments();
        await new MaintenanceCycleSeeds(database).ClearsMaintenanceCycles();
        await new GadgetSeeds(database).ClearsGadgets();
        await new VehicleSeeds(database).ClearsVehicles();
    }
}
