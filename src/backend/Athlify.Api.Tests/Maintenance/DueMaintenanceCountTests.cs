using static Athlify.Api.Tests.Infrastructure.DomainGraphQl;

namespace Athlify.Api.Tests.Maintenance;

/// <summary>The number of due maintenance cycles that the navigation shows.</summary>
[Category("#Unit")]
[Category("Domain")]
public class DueMaintenanceCountTests
{
    private readonly GraphQl _graphQl = new();
    private readonly DomainGraphQl _domainGraphQl = new();

    private const string CountQuery = "query { dueMaintenanceCycleCount }";

    private async Task<int> CountAsync(HttpClient client)
        => (await _graphQl.DataAsync(client, CountQuery)).GetProperty("dueMaintenanceCycleCount").GetInt32();

    private async Task DueCycleAsync(HttpClient client)
    {
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        await _domainGraphQl.CreateCycleAsync(client, _domainGraphQl.CycleInput(bikeId: bike, intervalDistance: 10, lastServiceDate: null));
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(2), 50, bike);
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
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        var retired = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client, _domainGraphQl.BikeInput(model: "Grizl", deactivationDate: "2025-06-01")));
        var computer = _domainGraphQl.Id(await _domainGraphQl.CreateGadgetAsync(client, _domainGraphQl.GadgetInput(bikeIds: [bike])));
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(2), 95, bike, computer);
        await _domainGraphQl.CreateCycleAsync(client, _domainGraphQl.CycleInput(bikeId: bike, intervalDistance: 90, lastServiceDate: null));
        await _domainGraphQl.CreateCycleAsync(client, _domainGraphQl.CycleInput(gadgetId: computer, intervalDistance: 50, lastServiceDate: null));
        await _domainGraphQl.CreateCycleAsync(client, _domainGraphQl.CycleInput(bikeId: bike, intervalDistance: 100, lastServiceDate: null));
        await _domainGraphQl.CreateCycleAsync(client, _domainGraphQl.CycleInput(bikeId: bike, intervalDistance: 1000, lastServiceDate: null));
        await _domainGraphQl.CreateCycleAsync(client, _domainGraphQl.CycleInput(bikeId: bike, intervalDistance: null, intervalDays: 30, lastServiceDate: null));
        await _domainGraphQl.CreateCycleAsync(client, _domainGraphQl.CycleInput(bikeId: retired, intervalDays: 1, lastServiceDate: "2025-01-01"));

        var garage = await _graphQl.DataAsync(client, GarageQuery);
        var statuses = new[] { "bikes", "gadgets" }
            .SelectMany(list => _graphQl.Nodes(garage, list))
            .SelectMany(item => item.GetProperty("maintenanceCycles").EnumerateArray())
            .Select(cycle => cycle.GetProperty("status").GetString()!)
            .ToList();

        await Assert.That(statuses).IsEquivalentTo(["DUE", "DUE", "DUE_SOON", "OK", "UNKNOWN", "INACTIVE"]);
        await Assert.That(await CountAsync(client)).IsEqualTo(2);
    }

    [Test]
    public async Task RisesWithTheRideThatFillsAnInterval()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        await _domainGraphQl.CreateCycleAsync(client, _domainGraphQl.CycleInput(bikeId: bike, intervalDistance: 100, lastServiceDate: null));
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(2), 60, bike);

        var before = await CountAsync(client);
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(2), 40, bike);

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
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(2), 60, bike);
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(10), 50, bike);
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(20), 5, bike);
        await _domainGraphQl.CreateCycleAsync(client, _domainGraphQl.CycleInput(bikeId: bike, intervalDistance: 100, lastServiceDate: oldestService));
        await _domainGraphQl.CreateCycleAsync(client, _domainGraphQl.CycleInput(bikeId: bike, intervalDistance: 40, lastServiceDate: "2025-06-05"));
        await _domainGraphQl.CreateCycleAsync(client, _domainGraphQl.CycleInput(bikeId: bike, intervalDistance: 40, lastServiceDate: "2025-06-15"));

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
