using static Athlify.Api.Tests.DomainGraphQl;
using static Athlify.Api.Tests.GraphQl;

namespace Athlify.Api.Tests;

/// <summary>The number of due maintenance cycles that the navigation shows.</summary>
public class DueMaintenanceCountTests
{
    private const string CountQuery = "query { dueMaintenanceCycleCount }";

    private static async Task<int> CountAsync(HttpClient client) =>
        (await DataAsync(client, CountQuery)).GetProperty("dueMaintenanceCycleCount").GetInt32();

    private static async Task DueCycleAsync(HttpClient client)
    {
        var bike = Id(await CreateVehicleAsync(client));
        await CreateCycleAsync(client, CycleInput(vehicleId: bike, intervalDistance: 10, lastServiceDate: null));
        await RideAsync(client, Day(2), 50, bike);
    }

    [Test]
    public async Task IsZeroWithoutCycles()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");

        await Assert.That(await CountAsync(client)).IsEqualTo(0);
    }

    [Test]
    public async Task CountsOnlyDueCycles()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = Id(await CreateVehicleAsync(client));
        var retired = Id(await CreateVehicleAsync(client, VehicleInput(model: "Grizl", deactivationDate: "2025-06-01")));
        var computer = Id(await CreateGadgetAsync(client, GadgetInput(vehicleIds: [bike])));
        await RideAsync(client, Day(2), 95, bike);
        await CreateCycleAsync(client, CycleInput(vehicleId: bike, intervalDistance: 90, lastServiceDate: null));
        await CreateCycleAsync(client, CycleInput(gadgetId: computer, intervalDistance: 50, lastServiceDate: null));
        await CreateCycleAsync(client, CycleInput(vehicleId: bike, intervalDistance: 100, lastServiceDate: null));
        await CreateCycleAsync(client, CycleInput(vehicleId: bike, intervalDistance: 1000, lastServiceDate: null));
        await CreateCycleAsync(client, CycleInput(vehicleId: bike, intervalDistance: null, intervalDays: 30, lastServiceDate: null));
        await CreateCycleAsync(client, CycleInput(vehicleId: retired, intervalDays: 1, lastServiceDate: "2025-01-01"));

        var garage = await DataAsync(client, GarageQuery);
        var statuses = new[] { "vehicles", "gadgets" }
            .SelectMany(list => Nodes(garage, list))
            .SelectMany(item => item.GetProperty("maintenanceCycles").EnumerateArray())
            .Select(cycle => cycle.GetProperty("status").GetString())
            .ToList();

        await Assert.That(statuses).IsEquivalentTo(new[] { "DUE", "DUE", "DUE_SOON", "OK", "UNKNOWN", "INACTIVE" });
        await Assert.That(await CountAsync(client)).IsEqualTo(2);
    }

    [Test]
    public async Task RisesWithTheRideThatFillsAnInterval()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = Id(await CreateVehicleAsync(client));
        await CreateCycleAsync(client, CycleInput(vehicleId: bike, intervalDistance: 100, lastServiceDate: null));
        await RideAsync(client, Day(2), 60, bike);

        var before = await CountAsync(client);
        await RideAsync(client, Day(2), 40, bike);

        await Assert.That(before).IsEqualTo(0);
        await Assert.That(await CountAsync(client)).IsEqualTo(1);
    }

    [Test]
    [Arguments(null, 2)]
    [Arguments("2025-06-03", 1)]
    public async Task CountsTheRidesSinceEachCyclesOwnService(string? oldestService, int expected)
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = Id(await CreateVehicleAsync(client));
        await RideAsync(client, Day(2), 60, bike);
        await RideAsync(client, Day(10), 50, bike);
        await RideAsync(client, Day(20), 5, bike);
        await CreateCycleAsync(client, CycleInput(vehicleId: bike, intervalDistance: 100, lastServiceDate: oldestService));
        await CreateCycleAsync(client, CycleInput(vehicleId: bike, intervalDistance: 40, lastServiceDate: "2025-06-05"));
        await CreateCycleAsync(client, CycleInput(vehicleId: bike, intervalDistance: 40, lastServiceDate: "2025-06-15"));

        await Assert.That(await CountAsync(client)).IsEqualTo(expected);
    }

    [Test]
    public async Task IgnoresOtherUsersCycles()
    {
        await using var factory = new GarageWebApplicationFactory();
        var luca = await factory.CreateClientForNewUserAsync("luca@example.com");
        var other = await factory.CreateClientForNewUserAsync("other@example.com");
        await DueCycleAsync(other);

        await Assert.That(await CountAsync(luca)).IsEqualTo(0);
        await Assert.That(await CountAsync(other)).IsEqualTo(1);
    }
}
