using Athlify.Api.Tests.SavedViews;
using System.Text.Json;

namespace Athlify.Api.Tests;

/// <summary>Looking up activity types, event types and saved views by their global id.</summary>
[Category("#Unit")]
[Category("Auth")]
public sealed class NodeLookupTests : WebApiTestBase
{
    private const string NodeQuery = """
        query($id: ID!) {
          node(id: $id) {
            ... on ActivityType { name }
            ... on EventType { name }
            ... on SavedView { name }
          }
        }
        """;

    private readonly GraphQl _graphQl = new();
    private readonly DomainGraphQl _domainGraphQl = new();
    private readonly SavedViewGraphQl _savedViewGraphQl = new();

    [Test]
    public async Task TheOwnerFindsEachRecordByItsId()
    {
        var luca = await CreateUserClientAsync("luca@example.com");
        var ids = await CreateRecordsAsync(luca);

        foreach (var (id, name) in ids)
        {
            var node = await NodeAsync(luca, id);
            await Assert.That(node.GetProperty("name").GetString()).IsEqualTo(name);
        }
    }

    [Test]
    public async Task AnotherUserFindsNothingByTheSameIds()
    {
        var luca = await CreateUserClientAsync("luca@example.com");
        var mia = await CreateUserClientAsync("mia@example.com");
        var ids = await CreateRecordsAsync(luca);

        foreach (var (id, _) in ids)
        {
            await Assert.That(_graphQl.IsNull(await NodeAsync(mia, id))).IsTrue();
        }
    }

    private async Task<(string Id, string Name)[]> CreateRecordsAsync(HttpClient client)
    {
        var activityType = await _domainGraphQl.CreateActivityTypeAsync(client, "Gravel");
        var eventType = await _domainGraphQl.CreateEventTypeAsync(client, "Crash");
        var savedView = _domainGraphQl.Id(await _savedViewGraphQl.SaveAsync(client, _savedViewGraphQl.Input("Long rides")));
        return [(activityType, "Gravel"), (eventType, "Crash"), (savedView, "Long rides")];
    }

    private async Task<JsonElement> NodeAsync(HttpClient client, string id)
        => (await _graphQl.DataAsync(client, NodeQuery, new { id })).GetProperty("node");
}
