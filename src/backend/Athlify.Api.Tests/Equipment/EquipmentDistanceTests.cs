using Athlify.Api.Domain.Equipment;
using Athlify.Api.Domain.Maintenance;
using System.Text.Json;
using static Athlify.Api.Tests.Infrastructure.DomainGraphQl;

namespace Athlify.Api.Tests.Equipment;

/// <summary>Calculated Garage fields: equipment distance and maintenance status.</summary>
[Category("#Unit")]
[Category("Domain")]
public class EquipmentDistanceTests
{
    private readonly GraphQl _graphQl = new();
    private readonly DomainGraphQl _domainGraphQl = new();

    private Task<JsonElement> GarageAsync(HttpClient client) => _graphQl.DataAsync(client, GarageQuery);

    [Test]
    public async Task BicycleTotalSkipsDeletedActivities()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(1), 30, bike);
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(2), 20, bike);
        var deleted = await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(3), 50, bike);
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(4), 70);
        await _graphQl.DataAsync(client, DeleteActivityMutation, new { id = deleted });

        var garage = await GarageAsync(client);

        await Assert.That(_domainGraphQl.TotalDistance(garage, "bikes", bike)).IsEqualTo(50);
    }

    [Test]
    public async Task GadgetTotalCountsOnlyTheActivitiesThatListIt()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        var otherBike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client, _domainGraphQl.BikeInput(model: "Grizl")));
        var computer = _domainGraphQl.Id(await _domainGraphQl.CreateGadgetAsync(client, _domainGraphQl.GadgetInput(bikeIds: [bike])));
        var unmounted = _domainGraphQl.Id(await _domainGraphQl.CreateGadgetAsync(client, _domainGraphQl.GadgetInput(model: "Varia")));
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(1), 30, bike);
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(2), 20, bike, computer);
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(3), 5, null, computer, unmounted);
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(4), 40, otherBike);

        var garage = await GarageAsync(client);

        await Assert.That(_domainGraphQl.TotalDistance(garage, "gadgets", computer)).IsEqualTo(20 + 5);
        await Assert.That(_domainGraphQl.TotalDistance(garage, "gadgets", unmounted)).IsEqualTo(5);
        await Assert.That(_domainGraphQl.TotalDistance(garage, "bikes", bike)).IsEqualTo(50);
        await Assert.That(_domainGraphQl.TotalDistance(garage, "bikes", otherBike)).IsEqualTo(40);
    }

    [Test]
    public async Task MergedActivityCountsInsteadOfItsOriginals()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        var first = await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(1, 8), 30, bike);
        var second = await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(1, 14), 20, bike);
        await _graphQl.DataAsync(client, """
            mutation($ids: [ID!]!) { mergeActivities(activityIds: $ids) { id } }
            """, new { ids = new[] { first, second } });

        var garage = await GarageAsync(client);

        await Assert.That(_domainGraphQl.TotalDistance(garage, "bikes", bike)).IsEqualTo(50);
    }

    [Test]
    public async Task TotalTimeSumsTheMovingTimeOfLinkedActivitiesAndCountsAMergeOnce()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        var computer = _domainGraphQl.Id(await _domainGraphQl.CreateGadgetAsync(client, _domainGraphQl.GadgetInput(bikeIds: [bike])));
        var first = await _domainGraphQl.RideForAsync(client, _domainGraphQl.Day(1, 8), 1800, bike, computer);
        var second = await _domainGraphQl.RideForAsync(client, _domainGraphQl.Day(1, 14), 1200, bike, computer);
        await _domainGraphQl.RideForAsync(client, _domainGraphQl.Day(2), 600, bike);
        await _graphQl.DataAsync(client, """
            mutation($ids: [ID!]!) { mergeActivities(activityIds: $ids) { id } }
            """, new { ids = new[] { first, second } });

        var garage = await GarageAsync(client);

        await Assert.That(_domainGraphQl.TotalTime(garage, "bikes", bike)).IsEqualTo(1800 + 1200 + 600);
        await Assert.That(_domainGraphQl.TotalTime(garage, "gadgets", computer)).IsEqualTo(1800 + 1200);
    }

    [Test]
    public async Task MountingAndUnmountingAGadgetChangesNoTotal()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        var computer = _domainGraphQl.Id(await _domainGraphQl.CreateGadgetAsync(client, _domainGraphQl.GadgetInput(bikeIds: [bike])));
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(1), 30, bike, computer);
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(2), 20, bike);
        var before = await GarageAsync(client);

        await _graphQl.DataAsync(client, UpdateGadgetMutation, new { id = computer, input = _domainGraphQl.GadgetInput(bikeIds: []) });
        var unmounted = await GarageAsync(client);

        await Assert.That(_domainGraphQl.TotalDistance(unmounted, "gadgets", computer)).IsEqualTo(_domainGraphQl.TotalDistance(before, "gadgets", computer));
        await Assert.That(_domainGraphQl.TotalDistance(unmounted, "bikes", bike)).IsEqualTo(_domainGraphQl.TotalDistance(before, "bikes", bike));
        await Assert.That(_domainGraphQl.TotalDistance(unmounted, "gadgets", computer)).IsEqualTo(30);
    }

    [Test]
    public async Task EquipmentWithoutRidesIsZero()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        var gadget = _domainGraphQl.Id(await _domainGraphQl.CreateGadgetAsync(client));
        var cycle = _domainGraphQl.Id(await _domainGraphQl.CreateCycleAsync(client, _domainGraphQl.CycleInput(bikeId: bike, intervalDistance: 1000, lastServiceDate: null)));

        var garage = await GarageAsync(client);
        var progress = _domainGraphQl.GarageCycle(garage, "bikes", bike, cycle);

        await Assert.That(_domainGraphQl.TotalDistance(garage, "bikes", bike)).IsEqualTo(0);
        await Assert.That(_domainGraphQl.TotalDistance(garage, "gadgets", gadget)).IsEqualTo(0);
        await Assert.That(progress.GetProperty("distanceSinceService").GetDouble()).IsEqualTo(0);
        await Assert.That(_graphQl.IsNull(progress.GetProperty("daysSinceService"))).IsTrue();
        await Assert.That(progress.GetProperty("status").GetString()).IsEqualTo("OK");
    }

    [Test]
    public async Task ForeignActivitiesAreNotCounted()
    {
        await using var factory = new GarageWebApplicationFactory();
        var luca = await factory.CreateClientForNewUserAsync("luca@example.com");
        var other = await factory.CreateClientForNewUserAsync("other@example.com");
        var lucasBike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(luca));
        var lucasGadget = _domainGraphQl.Id(await _domainGraphQl.CreateGadgetAsync(luca, _domainGraphQl.GadgetInput(bikeIds: [lucasBike])));
        var othersBike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(other));
        var othersGadget = _domainGraphQl.Id(await _domainGraphQl.CreateGadgetAsync(other, _domainGraphQl.GadgetInput(bikeIds: [othersBike])));
        await _domainGraphQl.RideAsync(luca, _domainGraphQl.Day(1), 30, lucasBike);
        await _domainGraphQl.RideAsync(other, _domainGraphQl.Day(1), 100, othersBike, othersGadget);

        var lucasGarage = await GarageAsync(luca);
        var othersGarage = await GarageAsync(other);

        await Assert.That(_domainGraphQl.Ids(_graphQl.Nodes(lucasGarage, "bikes"))).IsEquivalentTo([lucasBike]);
        await Assert.That(_domainGraphQl.TotalDistance(lucasGarage, "bikes", lucasBike)).IsEqualTo(30);
        await Assert.That(_domainGraphQl.TotalDistance(lucasGarage, "gadgets", lucasGadget)).IsEqualTo(0);
        await Assert.That(_domainGraphQl.TotalDistance(othersGarage, "bikes", othersBike)).IsEqualTo(100);
        await Assert.That(_domainGraphQl.TotalDistance(othersGarage, "gadgets", othersGadget)).IsEqualTo(100);
    }

    [Test]
    public async Task DistanceSinceServiceStartsAfterServiceDay()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        var cycle = _domainGraphQl.Id(await _domainGraphQl.CreateCycleAsync(client,
            _domainGraphQl.CycleInput(bikeId: bike, intervalDistance: 100, intervalDays: 100, lastServiceDate: "2025-06-10")));
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(5), 100, bike);
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(10, 23), 30, bike);
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(11, 0), 20, bike);
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(20), 5, bike);

        var garage = await GarageAsync(client);
        var progress = _domainGraphQl.GarageCycle(garage, "bikes", bike, cycle);

        await Assert.That(_domainGraphQl.TotalDistance(garage, "bikes", bike)).IsEqualTo(155);
        await Assert.That(progress.GetProperty("distanceSinceService").GetDouble()).IsEqualTo(25);
        await Assert.That(progress.GetProperty("daysSinceService").GetInt32()).IsEqualTo(20);
        await Assert.That(progress.GetProperty("status").GetString()).IsEqualTo("OK");
    }

    [Test]
    public async Task GadgetCycleIgnoresRidesOfItsMountedBicycle()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        var chain = _domainGraphQl.Id(await _domainGraphQl.CreateGadgetAsync(client, _domainGraphQl.GadgetInput(brand: "Shimano", model: "CN-M8100", bikeIds: [bike])));
        var cycle = _domainGraphQl.Id(await _domainGraphQl.CreateCycleAsync(client, _domainGraphQl.CycleInput(gadgetId: chain, intervalDistance: 100, lastServiceDate: null)));
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(1), 60, bike);
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(2), 50, null, chain);

        var garage = await GarageAsync(client);
        var progress = _domainGraphQl.GarageCycle(garage, "gadgets", chain, cycle);

        await Assert.That(progress.GetProperty("distanceSinceService").GetDouble()).IsEqualTo(50);
        await Assert.That(progress.GetProperty("status").GetString()).IsEqualTo("OK");
    }

    [Test]
    public async Task MountingAndDatesDoNotChangeAGadgetTotal()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        var computer = _domainGraphQl.Id(await _domainGraphQl.CreateGadgetAsync(client,
            _domainGraphQl.GadgetInput(bikeIds: [bike], purchaseDate: "2025-06-02", deactivationDate: "2025-06-04")));
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(1, 23), 1, bike);
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(2, 0), 2, bike);
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(4, 23), 4, bike);
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(5, 0), 8, bike);
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(6), 16, bike, computer);

        var garage = await GarageAsync(client);

        await Assert.That(_domainGraphQl.TotalDistance(garage, "gadgets", computer)).IsEqualTo(16);
        await Assert.That(_domainGraphQl.TotalDistance(garage, "bikes", bike)).IsEqualTo(1 + 2 + 4 + 8 + 16);
    }

    [Test]
    public async Task PurchaseDateDoesNotLimitLinkedRides()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        var chain = _domainGraphQl.Id(await _domainGraphQl.CreateGadgetAsync(client, _domainGraphQl.GadgetInput(bikeIds: [bike], purchaseDate: "2025-06-02")));
        var cycle = _domainGraphQl.Id(await _domainGraphQl.CreateCycleAsync(client, _domainGraphQl.CycleInput(gadgetId: chain, intervalDistance: 100, lastServiceDate: null)));
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(1), 90, bike, chain);
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(2), 40, bike);

        var garage = await GarageAsync(client);
        var progress = _domainGraphQl.GarageCycle(garage, "gadgets", chain, cycle);

        await Assert.That(progress.GetProperty("distanceSinceService").GetDouble()).IsEqualTo(90);
    }

    [Test]
    public async Task CycleOfDeactivatedEquipmentIsInactive()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client, _domainGraphQl.BikeInput(purchaseDate: "2025-01-01", deactivationDate: "2025-06-01")));
        var cycle = _domainGraphQl.Id(await _domainGraphQl.CreateCycleAsync(client, _domainGraphQl.CycleInput(bikeId: bike, intervalDistance: 10, lastServiceDate: null)));
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(1), 50, bike);

        var garage = await GarageAsync(client);
        var progress = _domainGraphQl.GarageCycle(garage, "bikes", bike, cycle);

        await Assert.That(_domainGraphQl.TotalDistance(garage, "bikes", bike)).IsEqualTo(50);
        await Assert.That(progress.GetProperty("distanceSinceService").GetDouble()).IsEqualTo(50);
        await Assert.That(progress.GetProperty("daysSinceService").GetInt32())
            .IsEqualTo(GarageWebApplicationFactory.Today.DayNumber - new DateOnly(2025, 1, 1).DayNumber);
        await Assert.That(progress.GetProperty("status").GetString()).IsEqualTo("INACTIVE");
    }

    [Test]
    public async Task GarageQueryLoadsAllCalculatedFields()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var (bike, gadget, bikeCycle, gadgetCycle) = await CreateGarageAsync(client);

        var garage = await GarageAsync(client);

        await Assert.That(_domainGraphQl.TotalDistance(garage, "bikes", bike)).IsEqualTo(30);
        await Assert.That(_domainGraphQl.TotalDistance(garage, "gadgets", gadget)).IsEqualTo(30);
        await Assert.That(_domainGraphQl.GarageCycle(garage, "bikes", bike, bikeCycle).GetProperty("status").GetString()).IsEqualTo("DUE_SOON");
        await Assert.That(_domainGraphQl.GarageCycle(garage, "gadgets", gadget, gadgetCycle).GetProperty("daysSinceService").GetInt32()).IsEqualTo(29);
    }

    [Test]
    public async Task CalculatedFieldsAreBatched()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bikes = new List<string>();
        for (var i = 0; i < 20; i++)
        {
            var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client, _domainGraphQl.BikeInput(model: $"Bike {i}")));
            bikes.Add(bike);
            await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(1 + i), 10, bike);
            await _domainGraphQl.CreateCycleAsync(client, _domainGraphQl.CycleInput(bikeId: bike, lastServiceDate: null));
        }

        for (var i = 0; i < 5; i++)
        {
            var gadget = _domainGraphQl.Id(await _domainGraphQl.CreateGadgetAsync(client, _domainGraphQl.GadgetInput(model: $"Gadget {i}", bikeIds: [bikes[i]])));
            await _domainGraphQl.CreateCycleAsync(client, _domainGraphQl.CycleInput(gadgetId: gadget, lastServiceDate: null));
        }

        factory.Batches.Clear();
        var garage = await GarageAsync(client);
        int BatchesOf(string loader) => factory.Batches.Count(name => name == loader);

        await Assert.That(_graphQl.Nodes(garage, "bikes").Count).IsEqualTo(20);
        await Assert.That(BatchesOf(nameof(EquipmentTotalsDataLoader))).IsEqualTo(1);
        await Assert.That(BatchesOf(nameof(MaintenanceProgressDataLoader))).IsBetween(1, 2);
    }

    [Test]
    public async Task NodeAndMutationResultCarryDistance()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var created = (await _graphQl.DataAsync(client,
            "mutation($input: BikeInput!) { createBike(bike: $input) { id totalDistance } }",
            new { input = _domainGraphQl.BikeInput() })).GetProperty("createBike");
        var bike = _domainGraphQl.Id(created);
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(1), 30, bike);
        var cycle = (await _graphQl.DataAsync(client, $$"""
            mutation($input: MaintenanceCycleInput!) { createMaintenanceCycle(maintenanceCycle: $input) { {{CycleProgressFields}} } }
            """, new { input = _domainGraphQl.CycleInput(bikeId: bike, intervalDistance: 30, lastServiceDate: null) }))
            .GetProperty("createMaintenanceCycle");

        var node = (await _graphQl.DataAsync(client, "query($id: ID!) { node(id: $id) { ... on Bike { totalDistance } } }",
            new { id = bike })).GetProperty("node");

        await Assert.That(created.GetProperty("totalDistance").GetDouble()).IsEqualTo(0);
        await Assert.That(node.GetProperty("totalDistance").GetDouble()).IsEqualTo(30);
        await Assert.That(cycle.GetProperty("distanceSinceService").GetDouble()).IsEqualTo(30);
        await Assert.That(cycle.GetProperty("status").GetString()).IsEqualTo("DUE");
    }

    [Test]
    public async Task GarageQueryStaysWithinCostLimits()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        await CreateGarageAsync(client);
        using var request = new HttpRequestMessage(HttpMethod.Post, "/graphql")
        {
            Content = JsonContent.Create(new { query = GarageQuery }),
        };
        request.Headers.Add("GraphQL-Cost", "report");

        var response = await client.SendAsync(request);
        using var body = await response.Content.ReadFromJsonAsync<JsonDocument>();
        var root = body!.RootElement;
        var cost = root.GetProperty("extensions").GetProperty("operationCost");

        await Assert.That(root.TryGetProperty("errors", out _)).IsFalse();
        await Assert.That(cost.GetProperty("fieldCost").GetDouble()).IsLessThan(10_000_000);
        await Assert.That(cost.GetProperty("typeCost").GetDouble()).IsLessThan(10_000_000);
    }

    private async Task<(string Bike, string Gadget, string BikeCycle, string GadgetCycle)> CreateGarageAsync(
        HttpClient client)
    {
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        var gadget = _domainGraphQl.Id(await _domainGraphQl.CreateGadgetAsync(client, _domainGraphQl.GadgetInput(bikeIds: [bike])));
        var bikeCycle = _domainGraphQl.Id(await _domainGraphQl.CreateCycleAsync(client, _domainGraphQl.CycleInput(bikeId: bike, intervalDistance: 32, lastServiceDate: null)));
        var gadgetCycle = _domainGraphQl.Id(await _domainGraphQl.CreateCycleAsync(client,
            _domainGraphQl.CycleInput(gadgetId: gadget, intervalDistance: null, intervalDays: 365, lastServiceDate: "2025-06-01")));
        await _domainGraphQl.RideAsync(client, _domainGraphQl.Day(1), 30, bike, gadget);
        return (bike, gadget, bikeCycle, gadgetCycle);
    }
}
