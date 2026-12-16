using static Athlify.Api.Tests.DomainGraphQl;

namespace Athlify.Api.Tests;

/// <summary>The maintenance list on a relational database, which has to translate its filters and projections.</summary>
public class MaintenanceCyclesRelationalTests
{
    private readonly MaintenanceCyclesGraphQl _list = new();

    [Test]
    public async Task FiltersByRelatedEquipment()
    {
        await using var factory = new SqliteWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = Id(await CreateBikeAsync(client));
        var computer = Id(await CreateGadgetAsync(client, GadgetInput(bikeIds: [bike])));
        await _list.CycleAsync(client, "On the bike", bike);
        await _list.CycleAsync(client, "On the computer", gadgetId: computer);

        var ofBike = await _list.ListAsync(client, new { bike });
        var ofGadget = await _list.ListAsync(client, new { gadget = computer });

        await Assert.That(_list.Names(ofBike)).IsEqualTo("On the bike, On the computer");
        await Assert.That(_list.Names(ofGadget)).IsEqualTo("On the bike, On the computer");
    }
}
