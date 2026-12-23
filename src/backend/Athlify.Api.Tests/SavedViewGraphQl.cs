using System.Text.Json;
using Athlify.Model.SavedViews;
using static Athlify.Api.Tests.GraphQl;

namespace Athlify.Api.Tests;

/// <summary>GraphQL documents shared by the saved-view endpoint tests.</summary>
public static class SavedViewGraphQl
{
    public const string Fields = """
        id
        scope
        name
        version
        data
        createdAt
        modifiedAt
        """;

    public static readonly string ListQuery = $$"""
        query($scope: SavedViewScope!) { savedViews(scope: $scope) { {{Fields}} } }
        """;

    public static readonly string SaveMutation = $$"""
        mutation($input: SavedViewInput!) { saveSavedView(savedView: $input) { {{Fields}} } }
        """;

    public const string DeleteMutation = """
        mutation($id: ID!) { deleteSavedView(id: $id) }
        """;

    public static readonly string UpdateMutation = $$"""
        mutation($id: ID!, $input: SavedViewUpdateInput!) { updateSavedView(id: $id, savedView: $input) { {{Fields}} } }
        """;

    public static readonly string ReorderMutation = $$"""
        mutation($scope: SavedViewScope!, $ids: [ID!]!) { reorderSavedViews(scope: $scope, ids: $ids) { {{Fields}} } }
        """;

    public static object UpdateInput(int version = 1, object? data = null, string? name = null) => new
    {
        name,
        version,
        data = data ?? new { query = "type=WALK" },
    };

    public static object Input(
        string name = "Long rides",
        string scope = "ACTIVITIES",
        int version = 1,
        object? data = null) => new
        {
            scope,
            name,
            version,
            data = data ?? new { query = "type=RIDE", columns = new[] { new { colId = "date", width = 120 } } },
        };

    public static async Task<JsonElement> SaveAsync(HttpClient client, object input) =>
        (await DataAsync(client, SaveMutation, new { input })).GetProperty("saveSavedView");

    public static async Task<IReadOnlyList<JsonElement>> ReorderAsync(
        HttpClient client, IEnumerable<string?> ids, string scope = "ACTIVITIES") =>
        (await DataAsync(client, ReorderMutation, new { scope, ids })).GetProperty("reorderSavedViews").EnumerateArray().ToList();

    public static string Names(IEnumerable<JsonElement> views) =>
        string.Join(",", views.Select(v => v.GetProperty("name").GetString()));

    public static async Task<IReadOnlyList<JsonElement>> ListAsync(HttpClient client, string scope = "ACTIVITIES") =>
        (await DataAsync(client, ListQuery, new { scope })).GetProperty("savedViews").EnumerateArray().ToList();
}
