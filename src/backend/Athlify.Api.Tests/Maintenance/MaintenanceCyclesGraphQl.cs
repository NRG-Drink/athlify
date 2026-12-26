using System.Text.Json;

namespace Athlify.Api.Tests.Maintenance;

/// <summary>The maintenance list query and cycles with a known place in its order.</summary>
public sealed class MaintenanceCyclesGraphQl
{
    private readonly GraphQl _graphQl = new();
    private readonly DomainGraphQl _domainGraphQl = new();

    public const string Query = """
        query($first: Int, $after: String, $last: Int, $before: String, $status: [MaintenanceStatus!],
              $bike: ID, $gadget: ID, $includeRelated: Boolean! = true) {
          maintenanceCycles(first: $first, after: $after, last: $last, before: $before, status: $status,
                            bike: $bike, gadget: $gadget, includeRelated: $includeRelated) {
            totalCount
            pageInfo { hasNextPage hasPreviousPage startCursor endCursor }
            nodes { id name status bike { model } gadget { model } }
          }
        }
        """;

    public async Task<JsonElement> ListAsync(HttpClient client, object? variables = null)
        => (await _graphQl.DataAsync(client, Query, variables)).GetProperty("maintenanceCycles");

    public string Names(JsonElement connection)
        => string.Join(", ", connection.GetProperty("nodes").EnumerateArray().Select(n => n.GetProperty("name").GetString()));

    public string? Cursor(JsonElement connection, string name)
        => connection.GetProperty("pageInfo").GetProperty(name).GetString();

    public bool HasPage(JsonElement connection, string name)
        => connection.GetProperty("pageInfo").GetProperty(name).GetBoolean();

    public async Task<string> CycleAsync(
        HttpClient client,
        string name,
        string? bikeId = null,
        string? gadgetId = null,
        int intervalDays = 100,
        string? lastServiceDate = "2025-06-20")
        => _domainGraphQl.Id(await _domainGraphQl.CreateCycleAsync(client, _domainGraphQl.CycleInput(
            bikeId: bikeId,
            gadgetId: gadgetId,
            name: name,
            intervalDistance: null,
            intervalDays: intervalDays,
            lastServiceDate: lastServiceDate)));
}
