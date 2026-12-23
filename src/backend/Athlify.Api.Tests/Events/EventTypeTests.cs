using Athlify.Api.Domain.Common;
using TUnit.Assertions.Enums;

namespace Athlify.Api.Tests.Events;

[Category("#Unit")]
[Category("Domain")]
public class EventTypeTests : WebApiTestBase
{
    private readonly GraphQl _graphQl = new();
    private readonly DomainGraphQl _domainGraphQl = new();

    private const string TypesQuery = "query { eventTypes { nodes { id name color eventCount } } }";
    private const string UpdateType = "mutation($id: ID!, $input: EventTypeInput!) { updateEventType(id: $id, eventType: $input) { name color } }";
    private const string DeleteType = "mutation($id: ID!) { deleteEventType(id: $id) }";
    private const string CreateEvent = "mutation($typeId: ID) { createEvent(event: { name: \"Fall\", typeId: $typeId, startDate: \"2026-09-12\", tagIds: [] }) { id type { name } } }";

    [Test]
    public async Task ColourStartsGrayAndARenameWithoutOneKeepsIt()
    {
        var client = await CreateUserClientAsync();
        var type = await _domainGraphQl.CreateEventTypeAsync(client, "  Crash ");
        var created = _graphQl.Nodes(await _graphQl.DataAsync(client, TypesQuery), "eventTypes").Single();

        await _graphQl.DataAsync(client, UpdateType, new { id = type, input = new { name = "Crash", color = "RED" } });
        var renamed = (await _graphQl.DataAsync(client, UpdateType, new { id = type, input = new { name = "Fall" } }))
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
        await _domainGraphQl.CreateEventTypeAsync(luca, "Crash");
        var other = await _domainGraphQl.CreateEventTypeAsync(luca, "Goal");

        var renameToDuplicate = await _graphQl.PostAsync(luca, UpdateType, new { id = other, input = new { name = " CRASH " } });
        await _domainGraphQl.CreateEventTypeAsync(mia, "crash");

        await Assert.That(_graphQl.ErrorCodes(renameToDuplicate)).Contains(DomainGraphQLException.ValidationCode);
        var extensions = renameToDuplicate.GetProperty("errors")[0].GetProperty("extensions");
        await Assert.That(extensions.GetProperty("rule").GetString()).IsEqualTo(UserLists.NameTakenRule);
    }

    [Test]
    public async Task AnotherUserCannotSeeChangeOrUseAType()
    {
        var luca = await CreateUserClientAsync("luca@example.com");
        var mia = await CreateUserClientAsync("mia@example.com");
        var type = await _domainGraphQl.CreateEventTypeAsync(luca, "Crash");

        var renamed = (await _graphQl.DataAsync(mia, UpdateType, new { id = type, input = new { name = "Mine" } }))
            .GetProperty("updateEventType");
        var deleted = (await _graphQl.DataAsync(mia, DeleteType, new { id = type })).GetProperty("deleteEventType");
        var used = await _graphQl.PostAsync(mia, CreateEvent, new { typeId = type });

        await Assert.That(_graphQl.IsNull(renamed)).IsTrue();
        await Assert.That(_graphQl.IsNull(deleted)).IsTrue();
        await Assert.That(_graphQl.ErrorCodes(used)).Contains(DomainGraphQLException.ValidationCode);
        await Assert.That(_graphQl.Nodes(await _graphQl.DataAsync(mia, TypesQuery), "eventTypes").Count).IsEqualTo(0);
    }

    [Test]
    public async Task DeletingTheLastUsedTypeLeavesItsEventsWithoutOne()
    {
        var client = await CreateUserClientAsync();
        var type = await _domainGraphQl.CreateEventTypeAsync(client, "Crash");
        var created = _domainGraphQl.Id((await _graphQl.DataAsync(client, CreateEvent, new { typeId = type })).GetProperty("createEvent"));
        var counted = _graphQl.Nodes(await _graphQl.DataAsync(client, TypesQuery), "eventTypes").Single();

        await _graphQl.DataAsync(client, DeleteType, new { id = type });

        var node = (await _graphQl.DataAsync(client, "query($id: ID!) { node(id: $id) { ... on Event { name type { name } } } }",
            new { id = created })).GetProperty("node");
        await Assert.That(counted.GetProperty("eventCount").GetInt32()).IsEqualTo(1);
        await Assert.That(node.GetProperty("name").GetString()).IsEqualTo("Fall");
        await Assert.That(_domainGraphQl.TypeName(node)).IsNull();
        await Assert.That(_graphQl.Nodes(await _graphQl.DataAsync(client, TypesQuery), "eventTypes").Count).IsEqualTo(0);
    }

    [Test]
    public async Task RestoreAddsOnlyTheMissingTypes()
    {
        var client = await CreateUserClientAsync();
        await _domainGraphQl.CreateEventTypeAsync(client, "ziel");
        const string restore = "mutation { restoreInitialTagsAndTypes }";

        await _graphQl.DataAsync(client, restore);
        await _graphQl.DataAsync(client, restore);

        var names = _graphQl.Nodes(await _graphQl.DataAsync(client, TypesQuery), "eventTypes")
            .Select(t => t.GetProperty("name").GetString()!).ToList();
        await Assert.That(names).IsEquivalentTo(
            ["Krankheit", "Pause", "Reparatur", "Sonstiges", "Sturz", "Verletzung", "ziel"], CollectionOrdering.Matching);
    }
}
