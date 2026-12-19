namespace Athlify.Api.Tests.Maintenance;

/// <summary>The maintenance list on a relational database.</summary>
[Category("#Unit")]
[Category("Domain")]
public class MaintenanceCyclesRelationalTests
{
    private readonly DomainGraphQl _domainGraphQl = new();

    private readonly MaintenanceCyclesGraphQl _list = new();

    [Test]
    public async Task FiltersByRelatedEquipment()
    {
        await using var factory = new SqliteWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        var computer = _domainGraphQl.Id(await _domainGraphQl.CreateGadgetAsync(client, _domainGraphQl.GadgetInput(bikeIds: [bike])));
        await _list.CycleAsync(client, "On the bike", bike);
        await _list.CycleAsync(client, "On the computer", gadgetId: computer);

        var ofBike = await _list.ListAsync(client, new { bike });
        var ofGadget = await _list.ListAsync(client, new { gadget = computer });

        await Assert.That(_list.Names(ofBike)).IsEqualTo("On the bike, On the computer");
        await Assert.That(_list.Names(ofGadget)).IsEqualTo("On the bike, On the computer");
    }
}
