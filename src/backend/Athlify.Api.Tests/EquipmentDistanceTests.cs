using System.Net.Http.Json;
using System.Text.Json;
using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.Gadgets;
using Athlify.Api.Domain.Maintenance;
using Athlify.Model.Bikes;
using Athlify.Model.Gadgets;
using static Athlify.Api.Tests.DomainGraphQl;
using static Athlify.Api.Tests.GraphQl;

namespace Athlify.Api.Tests;

/// <summary>The calculated Garage fields: ridden distance of bicycles and gadgets and the maintenance status.</summary>
public class EquipmentDistanceTests
{
    private static Task<JsonElement> GarageAsync(HttpClient client) => DataAsync(client, GarageQuery);

    [Test]
    public async Task BicycleTotalSkipsDeletedActivities()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = Id(await CreateBikeAsync(client));
        await RideAsync(client, Day(1), 30, bike);
        await RideAsync(client, Day(2), 20, bike);
        var deleted = await RideAsync(client, Day(3), 50, bike);
        await RideAsync(client, Day(4), 70);
        await DataAsync(client, DeleteActivityMutation, new { id = deleted });

        var garage = await GarageAsync(client);

        await Assert.That(TotalDistance(garage, "bikes", bike)).IsEqualTo(50);
    }

    [Test]
    public async Task GadgetTotalCountsOnlyTheActivitiesThatListIt()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = Id(await CreateBikeAsync(client));
        var otherBike = Id(await CreateBikeAsync(client, BikeInput(model: "Grizl")));
        var computer = Id(await CreateGadgetAsync(client, GadgetInput(bikeIds: [bike])));
        var unmounted = Id(await CreateGadgetAsync(client, GadgetInput(model: "Varia")));
        await RideAsync(client, Day(1), 30, bike);
        await RideAsync(client, Day(2), 20, bike, computer);
        await RideAsync(client, Day(3), 5, null, computer, unmounted);
        await RideAsync(client, Day(4), 40, otherBike);

        var garage = await GarageAsync(client);

        await Assert.That(TotalDistance(garage, "gadgets", computer)).IsEqualTo(20 + 5);
        await Assert.That(TotalDistance(garage, "gadgets", unmounted)).IsEqualTo(5);
        await Assert.That(TotalDistance(garage, "bikes", bike)).IsEqualTo(50);
        await Assert.That(TotalDistance(garage, "bikes", otherBike)).IsEqualTo(40);
    }

    [Test]
    public async Task MergedActivityCountsInsteadOfItsOriginals()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = Id(await CreateBikeAsync(client));
        var first = await RideAsync(client, Day(1, 8), 30, bike);
        var second = await RideAsync(client, Day(1, 14), 20, bike);
        await DataAsync(client, """
            mutation($ids: [ID!]!) { mergeActivities(activityIds: $ids) { id } }
            """, new { ids = new[] { first, second } });

        var garage = await GarageAsync(client);

        await Assert.That(TotalDistance(garage, "bikes", bike)).IsEqualTo(50);
    }

    [Test]
    public async Task TotalTimeSumsTheMovingTimeOfLinkedActivitiesAndCountsAMergeOnce()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = Id(await CreateBikeAsync(client));
        var computer = Id(await CreateGadgetAsync(client, GadgetInput(bikeIds: [bike])));
        var first = await RideForAsync(client, Day(1, 8), 1800, bike, computer);
        var second = await RideForAsync(client, Day(1, 14), 1200, bike, computer);
        await RideForAsync(client, Day(2), 600, bike);
        await DataAsync(client, """
            mutation($ids: [ID!]!) { mergeActivities(activityIds: $ids) { id } }
            """, new { ids = new[] { first, second } });

        var garage = await GarageAsync(client);

        await Assert.That(TotalTime(garage, "bikes", bike)).IsEqualTo(1800 + 1200 + 600);
        await Assert.That(TotalTime(garage, "gadgets", computer)).IsEqualTo(1800 + 1200);
    }

    [Test]
    public async Task MountingAndUnmountingAGadgetChangesNoTotal()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = Id(await CreateBikeAsync(client));
        var computer = Id(await CreateGadgetAsync(client, GadgetInput(bikeIds: [bike])));
        await RideAsync(client, Day(1), 30, bike, computer);
        await RideAsync(client, Day(2), 20, bike);
        var before = await GarageAsync(client);

        await DataAsync(client, UpdateGadgetMutation, new { id = computer, input = GadgetInput(bikeIds: []) });
        var unmounted = await GarageAsync(client);

        await Assert.That(TotalDistance(unmounted, "gadgets", computer)).IsEqualTo(TotalDistance(before, "gadgets", computer));
        await Assert.That(TotalDistance(unmounted, "bikes", bike)).IsEqualTo(TotalDistance(before, "bikes", bike));
        await Assert.That(TotalDistance(unmounted, "gadgets", computer)).IsEqualTo(30);
    }

    [Test]
    public async Task EquipmentWithoutRidesIsZero()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = Id(await CreateBikeAsync(client));
        var gadget = Id(await CreateGadgetAsync(client));
        var cycle = Id(await CreateCycleAsync(client, CycleInput(bikeId: bike, intervalDistance: 1000, lastServiceDate: null)));

        var garage = await GarageAsync(client);
        var progress = GarageCycle(garage, "bikes", bike, cycle);

        await Assert.That(TotalDistance(garage, "bikes", bike)).IsEqualTo(0);
        await Assert.That(TotalDistance(garage, "gadgets", gadget)).IsEqualTo(0);
        await Assert.That(progress.GetProperty("distanceSinceService").GetDouble()).IsEqualTo(0);
        await Assert.That(IsNull(progress.GetProperty("daysSinceService"))).IsTrue();
        await Assert.That(progress.GetProperty("status").GetString()).IsEqualTo("OK");
    }

    [Test]
    public async Task ForeignActivitiesAreNotCounted()
    {
        await using var factory = new GarageWebApplicationFactory();
        var luca = await factory.CreateClientForNewUserAsync("luca@example.com");
        var other = await factory.CreateClientForNewUserAsync("other@example.com");
        var lucasBike = Id(await CreateBikeAsync(luca));
        var lucasGadget = Id(await CreateGadgetAsync(luca, GadgetInput(bikeIds: [lucasBike])));
        var othersBike = Id(await CreateBikeAsync(other));
        var othersGadget = Id(await CreateGadgetAsync(other, GadgetInput(bikeIds: [othersBike])));
        await RideAsync(luca, Day(1), 30, lucasBike);
        await RideAsync(other, Day(1), 100, othersBike, othersGadget);

        var lucasGarage = await GarageAsync(luca);
        var othersGarage = await GarageAsync(other);

        await Assert.That(Ids(Nodes(lucasGarage, "bikes"))).IsEquivalentTo(new[] { lucasBike });
        await Assert.That(TotalDistance(lucasGarage, "bikes", lucasBike)).IsEqualTo(30);
        await Assert.That(TotalDistance(lucasGarage, "gadgets", lucasGadget)).IsEqualTo(0);
        await Assert.That(TotalDistance(othersGarage, "bikes", othersBike)).IsEqualTo(100);
        await Assert.That(TotalDistance(othersGarage, "gadgets", othersGadget)).IsEqualTo(100);
    }

    [Test]
    public async Task DistanceSinceServiceStartsAfterServiceDay()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = Id(await CreateBikeAsync(client));
        var cycle = Id(await CreateCycleAsync(client,
            CycleInput(bikeId: bike, intervalDistance: 100, intervalDays: 100, lastServiceDate: "2025-06-10")));
        await RideAsync(client, Day(5), 100, bike);
        await RideAsync(client, Day(10, 23), 30, bike);
        await RideAsync(client, Day(11, 0), 20, bike);
        await RideAsync(client, Day(20), 5, bike);

        var garage = await GarageAsync(client);
        var progress = GarageCycle(garage, "bikes", bike, cycle);

        await Assert.That(TotalDistance(garage, "bikes", bike)).IsEqualTo(155);
        await Assert.That(progress.GetProperty("distanceSinceService").GetDouble()).IsEqualTo(25);
        await Assert.That(progress.GetProperty("daysSinceService").GetInt32()).IsEqualTo(20);
        await Assert.That(progress.GetProperty("status").GetString()).IsEqualTo("OK");
    }

    [Test]
    public async Task GadgetCycleIgnoresRidesOfItsMountedBicycle()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = Id(await CreateBikeAsync(client));
        var chain = Id(await CreateGadgetAsync(client, GadgetInput(brand: "Shimano", model: "CN-M8100", bikeIds: [bike])));
        var cycle = Id(await CreateCycleAsync(client, CycleInput(gadgetId: chain, intervalDistance: 100, lastServiceDate: null)));
        await RideAsync(client, Day(1), 60, bike);
        await RideAsync(client, Day(2), 50, null, chain);

        var garage = await GarageAsync(client);
        var progress = GarageCycle(garage, "gadgets", chain, cycle);

        await Assert.That(progress.GetProperty("distanceSinceService").GetDouble()).IsEqualTo(50);
        await Assert.That(progress.GetProperty("status").GetString()).IsEqualTo("OK");
    }

    [Test]
    public async Task MountingAndDatesDoNotChangeAGadgetTotal()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = Id(await CreateBikeAsync(client));
        var computer = Id(await CreateGadgetAsync(client,
            GadgetInput(bikeIds: [bike], purchaseDate: "2025-06-02", deactivationDate: "2025-06-04")));
        await RideAsync(client, Day(1, 23), 1, bike);
        await RideAsync(client, Day(2, 0), 2, bike);
        await RideAsync(client, Day(4, 23), 4, bike);
        await RideAsync(client, Day(5, 0), 8, bike);
        await RideAsync(client, Day(6), 16, bike, computer);

        var garage = await GarageAsync(client);

        await Assert.That(TotalDistance(garage, "gadgets", computer)).IsEqualTo(16);
        await Assert.That(TotalDistance(garage, "bikes", bike)).IsEqualTo(1 + 2 + 4 + 8 + 16);
    }

    [Test]
    public async Task PurchaseDateDoesNotLimitLinkedRides()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = Id(await CreateBikeAsync(client));
        var chain = Id(await CreateGadgetAsync(client, GadgetInput(bikeIds: [bike], purchaseDate: "2025-06-02")));
        var cycle = Id(await CreateCycleAsync(client, CycleInput(gadgetId: chain, intervalDistance: 100, lastServiceDate: null)));
        await RideAsync(client, Day(1), 90, bike, chain);
        await RideAsync(client, Day(2), 40, bike);

        var garage = await GarageAsync(client);
        var progress = GarageCycle(garage, "gadgets", chain, cycle);

        await Assert.That(progress.GetProperty("distanceSinceService").GetDouble()).IsEqualTo(90);
    }

    [Test]
    public async Task CycleOfDeactivatedEquipmentIsInactive()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = Id(await CreateBikeAsync(client, BikeInput(purchaseDate: "2025-01-01", deactivationDate: "2025-06-01")));
        var cycle = Id(await CreateCycleAsync(client, CycleInput(bikeId: bike, intervalDistance: 10, lastServiceDate: null)));
        await RideAsync(client, Day(1), 50, bike);

        var garage = await GarageAsync(client);
        var progress = GarageCycle(garage, "bikes", bike, cycle);

        await Assert.That(TotalDistance(garage, "bikes", bike)).IsEqualTo(50);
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

        await Assert.That(TotalDistance(garage, "bikes", bike)).IsEqualTo(30);
        await Assert.That(TotalDistance(garage, "gadgets", gadget)).IsEqualTo(30);
        await Assert.That(GarageCycle(garage, "bikes", bike, bikeCycle).GetProperty("status").GetString()).IsEqualTo("DUE_SOON");
        await Assert.That(GarageCycle(garage, "gadgets", gadget, gadgetCycle).GetProperty("daysSinceService").GetInt32()).IsEqualTo(29);
    }

    [Test]
    public async Task CalculatedFieldsAreBatched()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bikes = new List<string>();
        for (var i = 0; i < 20; i++)
        {
            var bike = Id(await CreateBikeAsync(client, BikeInput(model: $"Bike {i}")));
            bikes.Add(bike);
            await RideAsync(client, Day(1 + i), 10, bike);
            await CreateCycleAsync(client, CycleInput(bikeId: bike, lastServiceDate: null));
        }

        for (var i = 0; i < 5; i++)
        {
            var gadget = Id(await CreateGadgetAsync(client, GadgetInput(model: $"Gadget {i}", bikeIds: [bikes[i]])));
            await CreateCycleAsync(client, CycleInput(gadgetId: gadget, lastServiceDate: null));
        }

        factory.Batches.Clear();
        var garage = await GarageAsync(client);
        int BatchesOf(string loader) => factory.Batches.Count(name => name == loader);

        await Assert.That(Nodes(garage, "bikes").Count).IsEqualTo(20);
        await Assert.That(BatchesOf(nameof(EquipmentTotalsDataLoader))).IsEqualTo(1);
        await Assert.That(BatchesOf(nameof(MaintenanceProgressDataLoader))).IsBetween(1, 2);
    }

    [Test]
    public async Task NodeAndMutationResultCarryDistance()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var created = (await DataAsync(client,
            "mutation($input: BikeInput!) { createBike(bike: $input) { id totalDistance } }",
            new { input = BikeInput() })).GetProperty("createBike");
        var bike = Id(created);
        await RideAsync(client, Day(1), 30, bike);
        var cycle = (await DataAsync(client, $$"""
            mutation($input: MaintenanceCycleInput!) { createMaintenanceCycle(maintenanceCycle: $input) { {{CycleProgressFields}} } }
            """, new { input = CycleInput(bikeId: bike, intervalDistance: 30, lastServiceDate: null) }))
            .GetProperty("createMaintenanceCycle");

        var node = (await DataAsync(client, "query($id: ID!) { node(id: $id) { ... on Bike { totalDistance } } }",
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

    private static async Task<(string Bike, string Gadget, string BikeCycle, string GadgetCycle)> CreateGarageAsync(
        HttpClient client)
    {
        var bike = Id(await CreateBikeAsync(client));
        var gadget = Id(await CreateGadgetAsync(client, GadgetInput(bikeIds: [bike])));
        var bikeCycle = Id(await CreateCycleAsync(client, CycleInput(bikeId: bike, intervalDistance: 32, lastServiceDate: null)));
        var gadgetCycle = Id(await CreateCycleAsync(client,
            CycleInput(gadgetId: gadget, intervalDistance: null, intervalDays: 365, lastServiceDate: "2025-06-01")));
        await RideAsync(client, Day(1), 30, bike, gadget);
        return (bike, gadget, bikeCycle, gadgetCycle);
    }
}
