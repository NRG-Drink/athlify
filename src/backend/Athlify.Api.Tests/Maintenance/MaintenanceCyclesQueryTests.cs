using Athlify.Api.Domain.Maintenance;
using static Athlify.Api.Tests.Infrastructure.DomainGraphQl;

namespace Athlify.Api.Tests.Maintenance;

/// <summary>The maintenance list: urgency order, paging, filters and ownership.</summary>
[Category("#Unit")]
[Category("Domain")]
public class MaintenanceCyclesQueryTests
{
    private readonly GraphQl _graphQl = new();
    private readonly DomainGraphQl _domainGraphQl = new();

    private const string UrgencyOrder = "Overdue, brakes, Chain, Soon, Never serviced, Fresh";

    private readonly MaintenanceCyclesGraphQl _list = new();

    private async Task CyclesOfEveryStatusAsync(HttpClient client)
    {
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        var retired = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client, _domainGraphQl.BikeInput(model: "Grizl", deactivationDate: "2025-06-01")));
        await _list.CycleAsync(client, "Fresh", bike);
        await _list.CycleAsync(client, "Never serviced", bike, lastServiceDate: null);
        await _list.CycleAsync(client, "Soon", bike, intervalDays: 30, lastServiceDate: "2025-06-02");
        await _list.CycleAsync(client, "Chain", bike, intervalDays: 30, lastServiceDate: "2025-05-31");
        await _list.CycleAsync(client, "brakes", bike, intervalDays: 30, lastServiceDate: "2025-05-31");
        await _list.CycleAsync(client, "Overdue", bike, intervalDays: 10, lastServiceDate: "2025-05-31");
        await _list.CycleAsync(client, "Retired", retired);
    }

    [Test]
    public async Task ListsByUrgencyThenShareThenName()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        await CyclesOfEveryStatusAsync(client);

        var list = await _list.ListAsync(client);

        await Assert.That(_list.Names(list)).IsEqualTo(UrgencyOrder);
        await Assert.That(list.GetProperty("totalCount").GetInt32()).IsEqualTo(6);
        await Assert.That(list.GetProperty("nodes")[0].GetProperty("bike").GetProperty("model").GetString())
            .IsEqualTo("Ultimate");
    }

    [Test]
    public async Task EqualCyclesKeepTheOrderOfTheirCreationAcrossPages()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        var older = await _list.CycleAsync(client, "Chain", bike);
        var newer = await _list.CycleAsync(client, "Chain", bike);

        var first = await _list.ListAsync(client, new { first = 1 });
        var second = await _list.ListAsync(client, new { first = 1, after = _list.Cursor(first, "endCursor") });

        await Assert.That(_domainGraphQl.Ids(first.GetProperty("nodes").EnumerateArray())).IsEquivalentTo([older]);
        await Assert.That(_domainGraphQl.Ids(second.GetProperty("nodes").EnumerateArray())).IsEquivalentTo([newer]);
    }

    [Test]
    public async Task PagesForwardAndBackward()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        await CyclesOfEveryStatusAsync(client);

        var first = await _list.ListAsync(client, new { first = 4 });
        var rest = await _list.ListAsync(client, new { first = 4, after = _list.Cursor(first, "endCursor") });
        var back = await _list.ListAsync(client, new { last = 2, before = _list.Cursor(rest, "startCursor") });

        await Assert.That($"{_list.Names(first)}, {_list.Names(rest)}").IsEqualTo(UrgencyOrder);
        await Assert.That(_list.HasPage(first, "hasNextPage")).IsTrue();
        await Assert.That(_list.HasPage(first, "hasPreviousPage")).IsFalse();
        await Assert.That(_list.HasPage(rest, "hasNextPage")).IsFalse();
        await Assert.That(_list.HasPage(rest, "hasPreviousPage")).IsTrue();
        await Assert.That(_list.Names(back)).IsEqualTo("Chain, Soon");
        await Assert.That(_list.HasPage(back, "hasPreviousPage")).IsTrue();
    }

    [Test]
    public async Task AServiceBetweenTwoPagesSkipsNoCycle()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        var overdue = await _list.CycleAsync(client, "Overdue", bike, intervalDays: 10, lastServiceDate: "2025-05-31");
        await _list.CycleAsync(client, "Chain", bike, intervalDays: 30, lastServiceDate: "2025-05-31");
        await _list.CycleAsync(client, "Fresh", bike);

        var first = await _list.ListAsync(client, new { first = 1 });
        await _graphQl.DataAsync(client, UpdateCycleMutation, new
        {
            id = overdue,
            input = _domainGraphQl.CycleInput(bikeId: bike, name: "Overdue", lastServiceDate: "2025-06-30"),
        });
        var next = await _list.ListAsync(client, new { first = 1, after = _list.Cursor(first, "endCursor") });

        await Assert.That(_list.Names(next)).IsEqualTo("Chain");
    }

    [Test]
    public async Task ReturnsTheDefaultPageSizeWithoutArguments()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        for (var i = 0; i < 101; i++)
        {
            await _list.CycleAsync(client, $"Cycle {i}", bike);
        }

        var list = await _list.ListAsync(client);

        await Assert.That(list.GetProperty("nodes").GetArrayLength()).IsEqualTo(100);
        await Assert.That(_list.HasPage(list, "hasNextPage")).IsTrue();
    }

    [Test]
    public async Task CalculatesTheProgressOfThePageOnlyOnce()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        await CyclesOfEveryStatusAsync(client);
        factory.Batches.Clear();

        var list = await _list.ListAsync(client, new { first = 2 });

        await Assert.That(list.GetProperty("nodes")[0].GetProperty("status").GetString()).IsEqualTo("DUE");
        await Assert.That(factory.Batches).DoesNotContain(nameof(MaintenanceProgressDataLoader));
    }

    [Test]
    public async Task FiltersByStatus()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        await CyclesOfEveryStatusAsync(client);

        var inactive = await _list.ListAsync(client, new { status = new[] { "INACTIVE" } });
        var soonAndOk = await _list.ListAsync(client, new { status = new[] { "OK", "DUE_SOON" } });

        await Assert.That(_list.Names(inactive)).IsEqualTo("Retired");
        await Assert.That(_list.Names(soonAndOk)).IsEqualTo("Soon, Fresh");
    }

    [Test]
    [Arguments(true, "On the bike, On the computer", "On the bike, On the computer")]
    [Arguments(false, "On the bike", "On the computer")]
    public async Task FiltersByBikeOrGadget(bool includeRelated, string ofBike, string ofGadget)
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        var other = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client, _domainGraphQl.BikeInput(model: "Grizl")));
        var computer = _domainGraphQl.Id(await _domainGraphQl.CreateGadgetAsync(client, _domainGraphQl.GadgetInput(bikeIds: [bike])));
        await _list.CycleAsync(client, "On the bike", bike);
        await _list.CycleAsync(client, "On the computer", gadgetId: computer);
        await _list.CycleAsync(client, "On the other bike", other);

        var bikeList = await _list.ListAsync(client, new { bike, includeRelated });
        var gadgetList = await _list.ListAsync(client, new { gadget = computer, includeRelated });

        await Assert.That(_list.Names(bikeList)).IsEqualTo(ofBike);
        await Assert.That(_list.Names(gadgetList)).IsEqualTo(ofGadget);
    }

    [Test]
    public async Task RefusesABikeTogetherWithAGadget()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        var computer = _domainGraphQl.Id(await _domainGraphQl.CreateGadgetAsync(client));

        var response = await _graphQl.PostAsync(client, MaintenanceCyclesGraphQl.Query, new { bike, gadget = computer });

        await _graphQl.AssertValidationRuleAsync(response, "gadget", MaintenanceCycleValidation.AtMostOneParentRule);
    }

    [Test]
    public async Task RefusesACursorItDidNotCreate()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");

        var response = await _graphQl.PostAsync(client, MaintenanceCyclesGraphQl.Query, new { first = 1, after = "MQ==" });

        await _graphQl.AssertValidationRuleAsync(response, "after", MaintenanceCursor.InvalidCursorRule);
    }

    [Test]
    public async Task NeverListsAnotherUsersCycles()
    {
        await using var factory = new GarageWebApplicationFactory();
        var luca = await factory.CreateClientForNewUserAsync("luca@example.com");
        var other = await factory.CreateClientForNewUserAsync("other@example.com");
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(other));
        await _list.CycleAsync(other, "Chain", bike);

        var all = await _list.ListAsync(luca);
        var ofTheirBike = await _list.ListAsync(luca, new { bike });

        await Assert.That(all.GetProperty("totalCount").GetInt32()).IsEqualTo(0);
        await Assert.That(_list.Names(ofTheirBike)).IsEqualTo("");
    }
}
