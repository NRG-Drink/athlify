using Athlify.Api.Database;
using Microsoft.Extensions.DependencyInjection;
using static Athlify.Api.Tests.DomainGraphQl;
using static Athlify.Api.Tests.GraphQl;

namespace Athlify.Api.Tests;

/// <summary>
/// The calculated Garage fields on PostgreSQL, where the projections must translate to SQL and the batches run
/// next to the root fields on real connections.
/// </summary>
public class EquipmentDistancePostgresTests
{
    [Test]
    public async Task GarageQueryLoadsAllCalculatedFieldsOnPostgreSql()
    {
        Skip.Unless(PostgresWebApplicationFactory.IsConfigured,
            $"Set {PostgresWebApplicationFactory.ConnectionVariable} to run the PostgreSQL tests.");
        await using var factory = new PostgresWebApplicationFactory();
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            await scope.ServiceProvider.GetRequiredService<AthlifyDbContext>().Database.EnsureCreatedAsync();
        }

        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = Id(await CreateVehicleAsync(client, VehicleInput(purchaseDate: "2025-01-01")));
        var chain = Id(await CreateGadgetAsync(client, GadgetInput(vehicleIds: [bike])));
        var bikeCycle = Id(await CreateCycleAsync(client,
            CycleInput(vehicleId: bike, intervalDistance: 100, lastServiceDate: "2025-06-10")));
        var chainCycle = Id(await CreateCycleAsync(client,
            CycleInput(gadgetId: chain, intervalDistance: 50, lastServiceDate: null)));
        await CreateActivityAsync(client, ActivityInput(date: new DateTime(2025, 6, 10, 23, 0, 0, DateTimeKind.Utc), distance: 30, vehicleId: bike));
        await CreateActivityAsync(client, ActivityInput(date: new DateTime(2025, 6, 11, 0, 0, 0, DateTimeKind.Utc), distance: 20, vehicleId: bike));
        await CreateActivityAsync(client, ActivityInput(date: new DateTime(2025, 6, 12, 8, 0, 0, DateTimeKind.Utc), distance: 5, gadgetIds: [chain]));

        var garage = await DataAsync(client, GarageQuery);
        var bikeProgress = GarageCycle(garage, "vehicles", bike, bikeCycle);
        var chainProgress = GarageCycle(garage, "gadgets", chain, chainCycle);

        await Assert.That(TotalDistance(garage, "vehicles", bike)).IsEqualTo(50);
        await Assert.That(TotalDistance(garage, "gadgets", chain)).IsEqualTo(55);
        await Assert.That(bikeProgress.GetProperty("distanceSinceService").GetDouble()).IsEqualTo(20);
        await Assert.That(chainProgress.GetProperty("distanceSinceService").GetDouble()).IsEqualTo(55);
        await Assert.That(chainProgress.GetProperty("status").GetString()).IsEqualTo("DUE");
    }
}
