using Athlify.Api.Domain.Users;
using static Athlify.Api.Tests.DomainGraphQl;
using static Athlify.Api.Tests.GraphQl;

namespace Athlify.Api.Tests;

/// <summary>InMemory cannot filter or sort through an empty type, so these need PostgreSQL.</summary>
public class EventTypePostgresTests
{
    private const string CreateEvent = "mutation($name: String!, $typeId: ID) { createEvent(event: { name: $name, typeId: $typeId, startDate: \"2026-09-12\", tagIds: [] }) { id } }";

    [Test]
    public async Task EventsAreFilteredAndSortedByTypeBesideUntypedOnes()
    {
        Skip.Unless(PostgresWebApplicationFactory.IsConfigured,
            $"Set {PostgresWebApplicationFactory.ConnectionVariable} to run the PostgreSQL tests.");
        await using var factory = new PostgresWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com", UserRole.User);
        var repair = await CreateEventTypeAsync(client, "Werkstatt");
        var goal = await CreateEventTypeAsync(client, "Ausblick");
        await DataAsync(client, CreateEvent, new { name = "New chain", typeId = repair });
        await DataAsync(client, CreateEvent, new { name = "Century", typeId = goal });
        await DataAsync(client, CreateEvent, new { name = "Untyped", typeId = (string?)null });

        var filtered = await DataAsync(client,
            "query($ids: [ID!]) { events(where: { type: { id: { in: $ids } } }) { nodes { name } } }",
            new { ids = new[] { repair } });
        var sorted = await DataAsync(client,
            "query { events(order: [{ type: { name: ASC } }]) { nodes { name type { name } } } }");

        await Assert.That(Nodes(filtered, "events").Single().GetProperty("name").GetString()).IsEqualTo("New chain");
        await Assert.That(string.Join(',', Nodes(sorted, "events").Select(e => e.GetProperty("name").GetString())))
            .IsEqualTo("Century,New chain,Untyped");
    }
}
