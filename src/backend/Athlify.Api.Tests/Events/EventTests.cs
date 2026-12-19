using Athlify.Api.Domain.Common;
using System.Text.Json;
using TUnit.Assertions.Enums;
using static Athlify.Api.Tests.Infrastructure.DomainGraphQl;

namespace Athlify.Api.Tests.Events;

[Category("#Unit")]
[Category("Domain")]
public class EventTests : WebApiTestBase
{
    private readonly GraphQl _graphQl = new();
    private readonly DomainGraphQl _domainGraphQl = new();

    private const string EventFields = "id name type { id name } description startDate endDate tags { id name } equipment { __typename id }";

    private static readonly string Create = $$"""
        mutation($input: EventInput!) { createEvent(event: $input) { {{EventFields}} } }
        """;

    private static readonly string Update = $$"""
        mutation($id: ID!, $input: EventInput!) { updateEvent(id: $id, event: $input) { {{EventFields}} } }
        """;

    private const string Delete = "mutation($id: ID!) { deleteEvent(id: $id) }";
    private const string EventsQuery = "query { events { nodes { id name } } }";

    private static object Input(
        string name = "Crash in the descent",
        string? typeId = null,
        string startDate = "2026-09-12",
        string? endDate = null,
        string? bikeId = null,
        string? gadgetId = null,
        params string[] tagIds)
        => new
        {
            name,
            typeId,
            bikeId,
            gadgetId,
            description = "Wet road",
            startDate,
            endDate,
            tagIds,
        };

    private async Task<JsonElement> CreateAsync(HttpClient client, object input)
        => (await _graphQl.DataAsync(client, Create, new { input })).GetProperty("createEvent");

    [Test]
    public async Task CreateUpdateAndDeleteKeepTypeDatesAndTags()
    {
        var client = await CreateUserClientAsync();
        var injury = _domainGraphQl.Id(await _domainGraphQl.CreateTagAsync(client, "injury"));

        var crash = await _domainGraphQl.CreateEventTypeAsync(client, "Crash");
        var hurt = await _domainGraphQl.CreateEventTypeAsync(client, "Injury");

        var created = await CreateAsync(client, Input(typeId: crash, tagIds: [injury]));
        var updated = (await _graphQl.DataAsync(client, Update, new
        {
            id = _domainGraphQl.Id(created),
            input = Input(name: "Collarbone", typeId: hurt, startDate: "2026-09-12", endDate: "2026-10-20"),
        })).GetProperty("updateEvent");
        var deleted = (await _graphQl.DataAsync(client, Delete, new { id = _domainGraphQl.Id(created) })).GetProperty("deleteEvent");

        await Assert.That(_domainGraphQl.TypeName(created)).IsEqualTo("Crash");
        await Assert.That(created.GetProperty("startDate").GetString()).IsEqualTo("2026-09-12");
        await Assert.That(_graphQl.IsNull(created.GetProperty("endDate"))).IsTrue();
        await Assert.That(_domainGraphQl.TagNames(created)).IsEquivalentTo(["injury"]);
        await Assert.That(_domainGraphQl.TypeName(updated)).IsEqualTo("Injury");
        await Assert.That(updated.GetProperty("endDate").GetString()).IsEqualTo("2026-10-20");
        await Assert.That(_domainGraphQl.TagNames(updated)).IsEmpty();
        await Assert.That(deleted.GetString()).IsEqualTo(_domainGraphQl.Id(created));
        await Assert.That(_graphQl.Nodes(await _graphQl.DataAsync(client, EventsQuery), "events").Count).IsEqualTo(0);
        await Assert.That(_graphQl.Nodes(await _graphQl.DataAsync(client, "query { tags { nodes { id } } }"), "tags").Count).IsEqualTo(1);
    }

    [Test]
    public async Task ListIsLatestStartFirst()
    {
        var client = await CreateUserClientAsync();
        await CreateAsync(client, Input(name: "Spring break", startDate: "2026-04-01"));
        await CreateAsync(client, Input(name: "Race goal", startDate: "2026-11-15"));
        await CreateAsync(client, Input(name: "New chain", startDate: "2026-07-03"));

        var names = _graphQl.Nodes(await _graphQl.DataAsync(client, EventsQuery), "events").Select(e => e.GetProperty("name").GetString()!).ToList();

        await Assert.That(names).IsEquivalentTo(["Race goal", "New chain", "Spring break"], CollectionOrdering.Matching);
    }

    [Test]
    [Arguments(" ", "2026-09-12", null)]
    [Arguments("Crash", "2026-09-12", "2026-09-11")]
    public async Task InvalidValuesAreRejected(string name, string startDate, string? endDate)
    {
        var client = await CreateUserClientAsync();

        var root = await _graphQl.PostAsync(client, Create, new { input = Input(name: name, startDate: startDate, endDate: endDate) });

        await Assert.That(_graphQl.ErrorCodes(root)).Contains(DomainGraphQLException.ValidationCode);
        await Assert.That(_graphQl.Nodes(await _graphQl.DataAsync(client, EventsQuery), "events").Count).IsEqualTo(0);
    }

    [Test]
    public async Task ForeignEventsAndTagsBehaveAsMissing()
    {
        var luca = await CreateUserClientAsync();
        var mia = await CreateUserClientAsync("mia@example.com");
        var lucasTag = _domainGraphQl.Id(await _domainGraphQl.CreateTagAsync(luca, "race"));
        var lucasEvent = _domainGraphQl.Id(await CreateAsync(luca, Input()));

        var list = _graphQl.Nodes(await _graphQl.DataAsync(mia, EventsQuery), "events");
        var update = (await _graphQl.DataAsync(mia, Update, new { id = lucasEvent, input = Input() })).GetProperty("updateEvent");
        var delete = (await _graphQl.DataAsync(mia, Delete, new { id = lucasEvent })).GetProperty("deleteEvent");
        var withForeignTag = await _graphQl.PostAsync(mia, Create, new { input = Input(tagIds: [lucasTag]) });

        await Assert.That(list.Count).IsEqualTo(0);
        await Assert.That(_graphQl.IsNull(update)).IsTrue();
        await Assert.That(_graphQl.IsNull(delete)).IsTrue();
        await Assert.That(_graphQl.ErrorCodes(withForeignTag)).Contains(DomainGraphQLException.ValidationCode);
        await Assert.That(_graphQl.Nodes(await _graphQl.DataAsync(luca, EventsQuery), "events").Count).IsEqualTo(1);
    }

    [Test]
    public async Task DeletingATagRemovesItFromEvents()
    {
        var client = await CreateUserClientAsync();
        var tag = _domainGraphQl.Id(await _domainGraphQl.CreateTagAsync(client, "goal"));
        var created = _domainGraphQl.Id(await CreateAsync(client, Input(tagIds: [tag])));

        await _graphQl.DataAsync(client, "mutation($id: ID!) { deleteTag(id: $id) }", new { id = tag });

        var node = (await _graphQl.DataAsync(client, $"query($id: ID!) {{ node(id: $id) {{ ... on Event {{ {EventFields} }} }} }}", new { id = created }))
            .GetProperty("node");
        await Assert.That(_domainGraphQl.TagNames(node)).IsEmpty();
    }

    [Test]
    public async Task AnEventIsLinkedToABicycleOrAGadgetAndTheLinkCanBeChangedAndCleared()
    {
        var client = await CreateUserClientAsync();
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        var gadget = _domainGraphQl.Id(await _domainGraphQl.CreateGadgetAsync(client));

        var onBike = await CreateAsync(client, Input(bikeId: bike));
        var onGadget = (await _graphQl.DataAsync(client, Update, new { id = _domainGraphQl.Id(onBike), input = Input(gadgetId: gadget) })).GetProperty("updateEvent");
        var cleared = (await _graphQl.DataAsync(client, Update, new { id = _domainGraphQl.Id(onBike), input = Input() })).GetProperty("updateEvent");

        await Assert.That(onBike.GetProperty("equipment").GetProperty("__typename").GetString()).IsEqualTo("Bike");
        await Assert.That(onBike.GetProperty("equipment").GetProperty("id").GetString()).IsEqualTo(bike);
        await Assert.That(onGadget.GetProperty("equipment").GetProperty("__typename").GetString()).IsEqualTo("Gadget");
        await Assert.That(onGadget.GetProperty("equipment").GetProperty("id").GetString()).IsEqualTo(gadget);
        await Assert.That(_graphQl.IsNull(cleared.GetProperty("equipment"))).IsTrue();
    }

    [Test]
    public async Task TheEquipmentLinkIsStillThereWhenTheEventIsListedAgain()
    {
        var client = await CreateUserClientAsync();
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        var gadget = _domainGraphQl.Id(await _domainGraphQl.CreateGadgetAsync(client));
        await CreateAsync(client, Input(name: "Repair", startDate: "2026-09-12", bikeId: bike));
        await CreateAsync(client, Input(name: "Battery", startDate: "2026-09-11", gadgetId: gadget));
        await CreateAsync(client, Input(name: "Goal", startDate: "2026-09-10"));

        var events = _graphQl.Nodes(await _graphQl.DataAsync(client, $"query {{ events {{ nodes {{ name equipment {{ __typename id }} }} }} }}"), "events");

        await Assert.That(events[0].GetProperty("equipment").GetProperty("id").GetString()).IsEqualTo(bike);
        await Assert.That(events[1].GetProperty("equipment").GetProperty("id").GetString()).IsEqualTo(gadget);
        await Assert.That(_graphQl.IsNull(events[2].GetProperty("equipment"))).IsTrue();
    }

    [Test]
    public async Task OneEventCannotBeLinkedToABicycleAndAGadgetAtOnce()
    {
        var client = await CreateUserClientAsync();
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        var gadget = _domainGraphQl.Id(await _domainGraphQl.CreateGadgetAsync(client));

        var root = await _graphQl.PostAsync(client, Create, new { input = Input(bikeId: bike, gadgetId: gadget) });

        await Assert.That(_graphQl.ErrorCodes(root)).Contains(DomainGraphQLException.ValidationCode);
        await Assert.That(_graphQl.Nodes(await _graphQl.DataAsync(client, EventsQuery), "events").Count).IsEqualTo(0);
    }

    [Test]
    public async Task ForeignEquipmentBehavesAsMissing()
    {
        var luca = await CreateUserClientAsync();
        var mia = await CreateUserClientAsync("mia@example.com");
        var lucasBike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(luca));
        var lucasGadget = _domainGraphQl.Id(await _domainGraphQl.CreateGadgetAsync(luca));

        var withBike = await _graphQl.PostAsync(mia, Create, new { input = Input(bikeId: lucasBike) });
        var withGadget = await _graphQl.PostAsync(mia, Create, new { input = Input(gadgetId: lucasGadget) });

        await Assert.That(_graphQl.ErrorCodes(withBike)).Contains(DomainGraphQLException.ValidationCode);
        await Assert.That(_graphQl.ErrorCodes(withGadget)).Contains(DomainGraphQLException.ValidationCode);
    }

    [Test]
    public async Task DeletingEquipmentKeepsItsEventsWithoutTheLink()
    {
        var client = await CreateUserClientAsync();
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        var gadget = _domainGraphQl.Id(await _domainGraphQl.CreateGadgetAsync(client));
        var onBike = _domainGraphQl.Id(await CreateAsync(client, Input(name: "Repair", bikeId: bike)));
        var onGadget = _domainGraphQl.Id(await CreateAsync(client, Input(name: "Battery", gadgetId: gadget)));

        await _graphQl.DataAsync(client, DeleteBikeMutation, new { id = bike });
        await _graphQl.DataAsync(client, DeleteGadgetMutation, new { id = gadget });

        var events = _graphQl.Nodes(await _graphQl.DataAsync(client, "query { events { nodes { id name equipment { id } } } }"), "events");
        await Assert.That(events.Count).IsEqualTo(2);
        await Assert.That(events.All(e => _graphQl.IsNull(e.GetProperty("equipment")))).IsTrue();
        await Assert.That(events.Select(e => e.GetProperty("id").GetString()!)).IsEquivalentTo([onBike, onGadget]);
    }

    [Test]
    public async Task DeactivatingEquipmentKeepsTheLinkOnItsEvents()
    {
        var client = await CreateUserClientAsync();
        var bike = await _domainGraphQl.CreateBikeAsync(client);
        var created = _domainGraphQl.Id(await CreateAsync(client, Input(bikeId: _domainGraphQl.Id(bike))));

        await _graphQl.DataAsync(client, UpdateBikeMutation, new { id = _domainGraphQl.Id(bike), input = _domainGraphQl.BikeInput(deactivationDate: "2026-10-01") });

        var node = (await _graphQl.DataAsync(client, $"query($id: ID!) {{ node(id: $id) {{ ... on Event {{ {EventFields} }} }} }}", new { id = created }))
            .GetProperty("node");
        await Assert.That(node.GetProperty("equipment").GetProperty("id").GetString()).IsEqualTo(_domainGraphQl.Id(bike));
    }
}
