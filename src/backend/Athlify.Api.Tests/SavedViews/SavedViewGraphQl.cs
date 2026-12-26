using System.Text.Json;

namespace Athlify.Api.Tests.SavedViews;

/// <summary>GraphQL documents shared by the saved-view endpoint tests.</summary>
public sealed class SavedViewGraphQl
{
    private readonly GraphQl _graphQl = new();

    public const string Fields = """
        id
        scope
        name
        color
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

    public static readonly string SetColorMutation = $$"""
        mutation($id: ID!, $color: TagColor) { setSavedViewColor(id: $id, color: $color) { {{Fields}} } }
        """;

    public object UpdateInput(int version = 1, object? data = null, string? name = null)
        => new
        {
            name,
            version,
            data = data ?? new { query = "type=WALK" },
        };

    public object Input(
        string name = "Long rides",
        string scope = "ACTIVITIES",
        int version = 1,
        object? data = null,
        string? color = null)
        => new
        {
            scope,
            name,
            color,
            version,
            data = data ?? new { query = "type=RIDE", columns = new[] { new { colId = "date", width = 120 } } },
        };

    public async Task<JsonElement> SaveAsync(HttpClient client, object input)
        => (await _graphQl.DataAsync(client, SaveMutation, new { input })).GetProperty("saveSavedView");

    public async Task<JsonElement> SetColorAsync(HttpClient client, string? id, string? color)
        => (await _graphQl.DataAsync(client, SetColorMutation, new { id, color })).GetProperty("setSavedViewColor");

    public async Task<IReadOnlyList<JsonElement>> ReorderAsync(
        HttpClient client, IEnumerable<string?> ids, string scope = "ACTIVITIES")
        => (await _graphQl.DataAsync(client, ReorderMutation, new { scope, ids })).GetProperty("reorderSavedViews").EnumerateArray().ToList();

    public string Names(IEnumerable<JsonElement> views)
        => string.Join(",", views.Select(v => v.GetProperty("name").GetString()));

    public async Task<IReadOnlyList<JsonElement>> ListAsync(HttpClient client, string scope = "ACTIVITIES")
        => (await _graphQl.DataAsync(client, ListQuery, new { scope })).GetProperty("savedViews").EnumerateArray().ToList();
}
