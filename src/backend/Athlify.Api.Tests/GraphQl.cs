using Athlify.Api.Domain.Common;
using System.Net.Http.Json;
using System.Text.Json;

namespace Athlify.Api.Tests;

/// <summary>A small GraphQL client shared by the endpoint tests.</summary>
public sealed class GraphQl
{
    public async Task<JsonElement> PostAsync(HttpClient client, string query, object? variables = null)
    {
        var response = await client.PostAsJsonAsync("/graphql", new { query, variables });
        using var body = await response.Content.ReadFromJsonAsync<JsonDocument>();
        return body!.RootElement.Clone();
    }

    public async Task<JsonElement> DataAsync(HttpClient client, string query, object? variables = null)
    {
        var root = await PostAsync(client, query, variables);
        if (root.TryGetProperty("errors", out var errors))
        {
            Assert.Fail($"GraphQL request returned errors: {errors.GetRawText()}");
        }

        return root.GetProperty("data");
    }

    private static readonly JsonElement NoExtensions = JsonDocument.Parse("{}").RootElement;

    public IReadOnlyList<JsonElement> ErrorExtensions(JsonElement root)
        => root.TryGetProperty("errors", out var errors)
            ? errors.EnumerateArray().Select(e => e.TryGetProperty("extensions", out var ext) ? ext : NoExtensions).ToList()
            : [];

    public IReadOnlyList<string> ErrorCodes(JsonElement root) => ExtensionValues(root, "code");

    public IReadOnlyList<string> ErrorFields(JsonElement root) => ExtensionValues(root, "field");

    private IReadOnlyList<string> ExtensionValues(JsonElement root, string name)
        => ErrorExtensions(root).Select(e => e.TryGetProperty(name, out var value) ? value.GetString() ?? "" : "").ToList();

    public async Task<string> GlobalIdAsync(HttpClient admin, string username)
    {
        var users = (await DataAsync(admin, "query { users { id username } }")).GetProperty("users").EnumerateArray();
        return users.Single(u => u.GetProperty("username").GetString() == username).GetProperty("id").GetString()!;
    }

    public async Task AssertValidationErrorAsync(JsonElement root, string field)
    {
        await Assert.That(ErrorCodes(root)).Contains(DomainGraphQLException.ValidationCode);
        await Assert.That(ErrorFields(root)).Contains(field);
    }

    public async Task AssertValidationRuleAsync(JsonElement root, string field, string? rule, int? maxLength = null)
    {
        var extensions = ErrorExtensions(root)
            .Single(e => e.TryGetProperty("field", out var f) && f.GetString() == field);
        await Assert.That(extensions.GetProperty("code").GetString()).IsEqualTo(DomainGraphQLException.ValidationCode);
        await Assert.That(extensions.TryGetProperty("rule", out var actualRule) ? actualRule.GetString() : null)
            .IsEqualTo(rule);
        if (maxLength is not null)
        {
            await Assert.That(extensions.GetProperty("maxLength").GetInt32()).IsEqualTo(maxLength.Value);
        }
    }

    public IReadOnlyList<JsonElement> Nodes(JsonElement data, string field)
        => data.GetProperty(field).GetProperty("nodes").EnumerateArray().ToList();

    public bool IsNull(JsonElement element) => element.ValueKind == JsonValueKind.Null;
}
