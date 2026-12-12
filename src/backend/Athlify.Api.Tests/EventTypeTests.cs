using Athlify.Api.Domain.Common;
using TUnit.Assertions.Enums;
using Athlify.Model.Events;
using static Athlify.Api.Tests.DomainGraphQl;
using static Athlify.Api.Tests.GraphQl;

namespace Athlify.Api.Tests;

public class EventTypeTests : WebApiTestBase
{
    private const string TypesQuery = "query { eventTypes { nodes { id name color eventCount } } }";
    private const string UpdateType = "mutation($id: ID!, $input: EventTypeInput!) { updateEventType(id: $id, eventType: $input) { name color } }";
    private const string DeleteType = "mutation($id: ID!) { deleteEventType(id: $id) }";
    private const string CreateEvent = "mutation($typeId: ID) { createEvent(event: { name: \"Fall\", typeId: $typeId, startDate: \"2026-09-12\", tagIds: [] }) { id type { name } } }";

    [Test]
    public async Task ColourStartsGrayAndARenameWithoutOneKeepsIt()
    {
        var client = await CreateUserClientAsync();
        var type = await CreateEventTypeAsync(client, "  Crash ");
        var created = Nodes(await DataAsync(client, TypesQuery), "eventTypes").Single();

        await DataAsync(client, UpdateType, new { id = type, input = new { name = "Crash", color = "RED" } });
        var renamed = (await DataAsync(client, UpdateType, new { id = type, input = new { name = "Fall" } }))
            .GetProperty("updateEventType");

        await Assert.That(created.GetProperty("name").GetString()).IsEqualTo("Crash");
        await Assert.That(created.GetProperty("color").GetString()).IsEqualTo("GRAY");
        await Assert.That(renamed.GetProperty("name").GetString()).IsEqualTo("Fall");
        await Assert.That(renamed.GetProperty("color").GetString()).IsEqualTo("RED");
    }

    [Test]
    public async Task DuplicateNameIsRejectedIgnoringCaseButAllowedForAnotherUser()
    {
        var luca = await CreateUserClientAsync("luca@example.com");
        var mia = await CreateUserClientAsync("mia@example.com");
        await CreateEventTypeAsync(luca, "Crash");
        var other = await CreateEventTypeAsync(luca, "Goal");

        var renameToDuplicate = await PostAsync(luca, UpdateType, new { id = other, input = new { name = " CRASH " } });
        await CreateEventTypeAsync(mia, "crash");

        await Assert.That(ErrorCodes(renameToDuplicate)).Contains(DomainErrors.ValidationCode);
        var extensions = renameToDuplicate.GetProperty("errors")[0].GetProperty("extensions");
        await Assert.That(extensions.GetProperty("rule").GetString()).IsEqualTo(UserLists.NameTakenRule);
    }

    [Test]
    public async Task AnotherUserCannotSeeChangeOrUseAType()
    {
        var luca = await CreateUserClientAsync("luca@example.com");
        var mia = await CreateUserClientAsync("mia@example.com");
        var type = await CreateEventTypeAsync(luca, "Crash");

        var renamed = (await DataAsync(mia, UpdateType, new { id = type, input = new { name = "Mine" } }))
            .GetProperty("updateEventType");
        var deleted = (await DataAsync(mia, DeleteType, new { id = type })).GetProperty("deleteEventType");
        var used = await PostAsync(mia, CreateEvent, new { typeId = type });

        await Assert.That(IsNull(renamed)).IsTrue();
        await Assert.That(IsNull(deleted)).IsTrue();
        await Assert.That(ErrorCodes(used)).Contains(DomainErrors.ValidationCode);
        await Assert.That(Nodes(await DataAsync(mia, TypesQuery), "eventTypes").Count).IsEqualTo(0);
    }

    [Test]
    public async Task DeletingTheLastUsedTypeLeavesItsEventsWithoutOne()
    {
        var client = await CreateUserClientAsync();
        var type = await CreateEventTypeAsync(client, "Crash");
        var created = Id((await DataAsync(client, CreateEvent, new { typeId = type })).GetProperty("createEvent"));
        var counted = Nodes(await DataAsync(client, TypesQuery), "eventTypes").Single();

        await DataAsync(client, DeleteType, new { id = type });

        var node = (await DataAsync(client, "query($id: ID!) { node(id: $id) { ... on Event { name type { name } } } }",
            new { id = created })).GetProperty("node");
        await Assert.That(counted.GetProperty("eventCount").GetInt32()).IsEqualTo(1);
        await Assert.That(node.GetProperty("name").GetString()).IsEqualTo("Fall");
        await Assert.That(TypeName(node)).IsNull();
        await Assert.That(Nodes(await DataAsync(client, TypesQuery), "eventTypes").Count).IsEqualTo(0);
    }

    [Test]
    public async Task RestoreAddsOnlyTheMissingTypes()
    {
        var client = await CreateUserClientAsync();
        await CreateEventTypeAsync(client, "ziel");
        const string restore = "mutation { restoreInitialTagsAndTypes }";

        await DataAsync(client, restore);
        await DataAsync(client, restore);

        var names = Nodes(await DataAsync(client, TypesQuery), "eventTypes")
            .Select(t => t.GetProperty("name").GetString()!).ToList();
        await Assert.That(names).IsEquivalentTo(
            new[] { "Krankheit", "Pause", "Reparatur", "Sonstiges", "Sturz", "Verletzung", "ziel" }, CollectionOrdering.Matching);
    }
}
