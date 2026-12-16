using System.Text.Json;
using static Athlify.Api.Tests.DomainGraphQl;
using static Athlify.Api.Tests.GraphQl;

namespace Athlify.Api.Tests;

/// <summary>The maintenance list query and cycles with a known place in its order.</summary>
public sealed class MaintenanceCyclesGraphQl
{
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
        => (await DataAsync(client, Query, variables)).GetProperty("maintenanceCycles");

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
        => Id(await CreateCycleAsync(client, CycleInput(
            bikeId: bikeId,
            gadgetId: gadgetId,
            name: name,
            intervalDistance: null,
            intervalDays: intervalDays,
            lastServiceDate: lastServiceDate)));
}
