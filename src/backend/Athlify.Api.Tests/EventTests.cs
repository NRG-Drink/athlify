using System.Text.Json;
using Athlify.Api.Domain.Common;
using TUnit.Assertions.Enums;
using Athlify.Model.Events;
using static Athlify.Api.Tests.DomainGraphQl;
using static Athlify.Api.Tests.GraphQl;

namespace Athlify.Api.Tests;

public class EventTests : WebApiTestBase
{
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
        params string[] tagIds) => new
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

    private static async Task<JsonElement> CreateAsync(HttpClient client, object input) =>
        (await DataAsync(client, Create, new { input })).GetProperty("createEvent");

    [Test]
    public async Task CreateUpdateAndDeleteKeepTypeDatesAndTags()
    {
        var client = await CreateUserClientAsync();
        var injury = Id(await CreateTagAsync(client, "injury"));

        var crash = await CreateEventTypeAsync(client, "Crash");
        var hurt = await CreateEventTypeAsync(client, "Injury");

        var created = await CreateAsync(client, Input(typeId: crash, tagIds: [injury]));
        var updated = (await DataAsync(client, Update, new
        {
            id = Id(created),
            input = Input(name: "Collarbone", typeId: hurt, startDate: "2026-09-12", endDate: "2026-10-20"),
        })).GetProperty("updateEvent");
        var deleted = (await DataAsync(client, Delete, new { id = Id(created) })).GetProperty("deleteEvent");

        await Assert.That(TypeName(created)).IsEqualTo("Crash");
        await Assert.That(created.GetProperty("startDate").GetString()).IsEqualTo("2026-09-12");
        await Assert.That(IsNull(created.GetProperty("endDate"))).IsTrue();
        await Assert.That(TagNames(created)).IsEquivalentTo(new[] { "injury" });
        await Assert.That(TypeName(updated)).IsEqualTo("Injury");
        await Assert.That(updated.GetProperty("endDate").GetString()).IsEqualTo("2026-10-20");
        await Assert.That(TagNames(updated)).IsEmpty();
        await Assert.That(deleted.GetString()).IsEqualTo(Id(created));
        await Assert.That(Nodes(await DataAsync(client, EventsQuery), "events").Count).IsEqualTo(0);
        await Assert.That(Nodes(await DataAsync(client, "query { tags { nodes { id } } }"), "tags").Count).IsEqualTo(1);
    }

    [Test]
    public async Task ListIsLatestStartFirst()
    {
        var client = await CreateUserClientAsync();
        await CreateAsync(client, Input(name: "Spring break", startDate: "2026-04-01"));
        await CreateAsync(client, Input(name: "Race goal", startDate: "2026-11-15"));
        await CreateAsync(client, Input(name: "New chain", startDate: "2026-07-03"));

        var names = Nodes(await DataAsync(client, EventsQuery), "events").Select(e => e.GetProperty("name").GetString()!).ToList();

        await Assert.That(names).IsEquivalentTo(new[] { "Race goal", "New chain", "Spring break" }, CollectionOrdering.Matching);
    }

    [Test]
    [Arguments(" ", "2026-09-12", null)]
    [Arguments("Crash", "2026-09-12", "2026-09-11")]
    public async Task InvalidValuesAreRejected(string name, string startDate, string? endDate)
    {
        var client = await CreateUserClientAsync();

        var root = await PostAsync(client, Create, new { input = Input(name: name, startDate: startDate, endDate: endDate) });

        await Assert.That(ErrorCodes(root)).Contains(DomainErrors.ValidationCode);
        await Assert.That(Nodes(await DataAsync(client, EventsQuery), "events").Count).IsEqualTo(0);
    }

    [Test]
    public async Task ForeignEventsAndTagsBehaveAsMissing()
    {
        var luca = await CreateUserClientAsync();
        var mia = await CreateUserClientAsync("mia@example.com");
        var lucasTag = Id(await CreateTagAsync(luca, "race"));
        var lucasEvent = Id(await CreateAsync(luca, Input()));

        var list = Nodes(await DataAsync(mia, EventsQuery), "events");
        var update = (await DataAsync(mia, Update, new { id = lucasEvent, input = Input() })).GetProperty("updateEvent");
        var delete = (await DataAsync(mia, Delete, new { id = lucasEvent })).GetProperty("deleteEvent");
        var withForeignTag = await PostAsync(mia, Create, new { input = Input(tagIds: [lucasTag]) });

        await Assert.That(list.Count).IsEqualTo(0);
        await Assert.That(IsNull(update)).IsTrue();
        await Assert.That(IsNull(delete)).IsTrue();
        await Assert.That(ErrorCodes(withForeignTag)).Contains(DomainErrors.ValidationCode);
        await Assert.That(Nodes(await DataAsync(luca, EventsQuery), "events").Count).IsEqualTo(1);
    }

    [Test]
    public async Task DeletingATagRemovesItFromEvents()
    {
        var client = await CreateUserClientAsync();
        var tag = Id(await CreateTagAsync(client, "goal"));
        var created = Id(await CreateAsync(client, Input(tagIds: [tag])));

        await DataAsync(client, "mutation($id: ID!) { deleteTag(id: $id) }", new { id = tag });

        var node = (await DataAsync(client, $"query($id: ID!) {{ node(id: $id) {{ ... on Event {{ {EventFields} }} }} }}", new { id = created }))
            .GetProperty("node");
        await Assert.That(TagNames(node)).IsEmpty();
    }

    [Test]
    public async Task AnEventIsLinkedToABicycleOrAGadgetAndTheLinkCanBeChangedAndCleared()
    {
        var client = await CreateUserClientAsync();
        var bike = Id(await CreateBikeAsync(client));
        var gadget = Id(await CreateGadgetAsync(client));

        var onBike = await CreateAsync(client, Input(bikeId: bike));
        var onGadget = (await DataAsync(client, Update, new { id = Id(onBike), input = Input(gadgetId: gadget) })).GetProperty("updateEvent");
        var cleared = (await DataAsync(client, Update, new { id = Id(onBike), input = Input() })).GetProperty("updateEvent");

        await Assert.That(onBike.GetProperty("equipment").GetProperty("__typename").GetString()).IsEqualTo("Bike");
        await Assert.That(onBike.GetProperty("equipment").GetProperty("id").GetString()).IsEqualTo(bike);
        await Assert.That(onGadget.GetProperty("equipment").GetProperty("__typename").GetString()).IsEqualTo("Gadget");
        await Assert.That(onGadget.GetProperty("equipment").GetProperty("id").GetString()).IsEqualTo(gadget);
        await Assert.That(IsNull(cleared.GetProperty("equipment"))).IsTrue();
    }

    [Test]
    public async Task TheEquipmentLinkIsStillThereWhenTheEventIsListedAgain()
    {
        var client = await CreateUserClientAsync();
        var bike = Id(await CreateBikeAsync(client));
        var gadget = Id(await CreateGadgetAsync(client));
        await CreateAsync(client, Input(name: "Repair", startDate: "2026-09-12", bikeId: bike));
        await CreateAsync(client, Input(name: "Battery", startDate: "2026-09-11", gadgetId: gadget));
        await CreateAsync(client, Input(name: "Goal", startDate: "2026-09-10"));

        var events = Nodes(await DataAsync(client, $"query {{ events {{ nodes {{ name equipment {{ __typename id }} }} }} }}"), "events");

        await Assert.That(events[0].GetProperty("equipment").GetProperty("id").GetString()).IsEqualTo(bike);
        await Assert.That(events[1].GetProperty("equipment").GetProperty("id").GetString()).IsEqualTo(gadget);
        await Assert.That(IsNull(events[2].GetProperty("equipment"))).IsTrue();
    }

    [Test]
    public async Task OneEventCannotBeLinkedToABicycleAndAGadgetAtOnce()
    {
        var client = await CreateUserClientAsync();
        var bike = Id(await CreateBikeAsync(client));
        var gadget = Id(await CreateGadgetAsync(client));

        var root = await PostAsync(client, Create, new { input = Input(bikeId: bike, gadgetId: gadget) });

        await Assert.That(ErrorCodes(root)).Contains(DomainErrors.ValidationCode);
        await Assert.That(Nodes(await DataAsync(client, EventsQuery), "events").Count).IsEqualTo(0);
    }

    [Test]
    public async Task ForeignEquipmentBehavesAsMissing()
    {
        var luca = await CreateUserClientAsync();
        var mia = await CreateUserClientAsync("mia@example.com");
        var lucasBike = Id(await CreateBikeAsync(luca));
        var lucasGadget = Id(await CreateGadgetAsync(luca));

        var withBike = await PostAsync(mia, Create, new { input = Input(bikeId: lucasBike) });
        var withGadget = await PostAsync(mia, Create, new { input = Input(gadgetId: lucasGadget) });

        await Assert.That(ErrorCodes(withBike)).Contains(DomainErrors.ValidationCode);
        await Assert.That(ErrorCodes(withGadget)).Contains(DomainErrors.ValidationCode);
    }

    [Test]
    public async Task DeletingEquipmentKeepsItsEventsWithoutTheLink()
    {
        var client = await CreateUserClientAsync();
        var bike = Id(await CreateBikeAsync(client));
        var gadget = Id(await CreateGadgetAsync(client));
        var onBike = Id(await CreateAsync(client, Input(name: "Repair", bikeId: bike)));
        var onGadget = Id(await CreateAsync(client, Input(name: "Battery", gadgetId: gadget)));

        await DataAsync(client, DeleteBikeMutation, new { id = bike });
        await DataAsync(client, DeleteGadgetMutation, new { id = gadget });

        var events = Nodes(await DataAsync(client, "query { events { nodes { id name equipment { id } } } }"), "events");
        await Assert.That(events.Count).IsEqualTo(2);
        await Assert.That(events.All(e => IsNull(e.GetProperty("equipment")))).IsTrue();
        await Assert.That(events.Select(e => e.GetProperty("id").GetString()!)).IsEquivalentTo(new[] { onBike, onGadget });
    }

    [Test]
    public async Task DeactivatingEquipmentKeepsTheLinkOnItsEvents()
    {
        var client = await CreateUserClientAsync();
        var bike = await CreateBikeAsync(client);
        var created = Id(await CreateAsync(client, Input(bikeId: Id(bike))));

        await DataAsync(client, UpdateBikeMutation, new { id = Id(bike), input = BikeInput(deactivationDate: "2026-10-01") });

        var node = (await DataAsync(client, $"query($id: ID!) {{ node(id: $id) {{ ... on Event {{ {EventFields} }} }} }}", new { id = created }))
            .GetProperty("node");
        await Assert.That(node.GetProperty("equipment").GetProperty("id").GetString()).IsEqualTo(Id(bike));
    }
}
