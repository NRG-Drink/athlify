using static Athlify.Api.Tests.Infrastructure.DomainGraphQl;

namespace Athlify.Api.Tests.Equipment;

/// <summary>Calculated Garage fields against a relational database.</summary>
[Category("#Unit")]
[Category("Domain")]
public class EquipmentDistanceRelationalTests
{
    private readonly GraphQl _graphQl = new();
    private readonly DomainGraphQl _domainGraphQl = new();

    [Test]
    public async Task GarageQueryLoadsAllCalculatedFields()
    {
        await using var factory = new SqliteWebApplicationFactory();

        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client, _domainGraphQl.BikeInput(purchaseDate: "2025-01-01")));
        var chain = _domainGraphQl.Id(await _domainGraphQl.CreateGadgetAsync(client, _domainGraphQl.GadgetInput(bikeIds: [bike])));
        var bikeCycle = _domainGraphQl.Id(await _domainGraphQl.CreateCycleAsync(client,
            _domainGraphQl.CycleInput(bikeId: bike, intervalDistance: 100, lastServiceDate: "2025-06-10")));
        var chainCycle = _domainGraphQl.Id(await _domainGraphQl.CreateCycleAsync(client,
            _domainGraphQl.CycleInput(gadgetId: chain, intervalDistance: 50, lastServiceDate: null)));
        await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(date: new DateTime(2025, 6, 10, 23, 0, 0, DateTimeKind.Utc), distance: 30, bikeId: bike, gadgetIds: [chain]));
        await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(date: new DateTime(2025, 6, 11, 0, 0, 0, DateTimeKind.Utc), distance: 20, bikeId: bike, gadgetIds: [chain]));
        await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(date: new DateTime(2025, 6, 12, 8, 0, 0, DateTimeKind.Utc), distance: 5, gadgetIds: [chain]));

        var garage = await _graphQl.DataAsync(client, GarageQuery);
        var bikeProgress = _domainGraphQl.GarageCycle(garage, "bikes", bike, bikeCycle);
        var chainProgress = _domainGraphQl.GarageCycle(garage, "gadgets", chain, chainCycle);

        await Assert.That(_domainGraphQl.TotalDistance(garage, "bikes", bike)).IsEqualTo(50);
        await Assert.That(_domainGraphQl.TotalDistance(garage, "gadgets", chain)).IsEqualTo(55);
        await Assert.That(bikeProgress.GetProperty("distanceSinceService").GetDouble()).IsEqualTo(20);
        await Assert.That(chainProgress.GetProperty("distanceSinceService").GetDouble()).IsEqualTo(55);
        await Assert.That(chainProgress.GetProperty("status").GetString()).IsEqualTo("DUE");
    }
}
