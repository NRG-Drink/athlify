using System.Net.Http.Json;
using TUnit.AspNetCore;

namespace Athlify.Api.Tests.Hosting;

[Category("#Internal")]
[Category("Platform")]
public class ResponseCompressionTests : WebApplicationTest<WebRootWebApplicationFactory, Program>
{
    private async Task<IReadOnlyCollection<string>> EncodingsAsync(HttpRequestMessage request, string accepted)
    {
        using var client = Factory.CreateClient();
        request.Headers.AcceptEncoding.ParseAdd(accepted);

        using var response = await client.SendAsync(request);

        response.EnsureSuccessStatusCode();
        return [.. response.Content.Headers.ContentEncoding];
    }

    [Test]
    [Arguments("/assets/index-abc123.js", "zstd")]
    [Arguments("/assets/index-abc123.js", "br")]
    [Arguments("/assets/index-abc123.js", "gzip")]
    [Arguments("/dashboard", "br")]
    [Arguments("/manifest.webmanifest", "br")]
    [Arguments("https://localhost/assets/index-abc123.js", "br")]
    public async Task FrontendFilesAreCompressed(string path, string encoding)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, path);

        await Assert.That(await EncodingsAsync(request, encoding)).IsEquivalentTo([encoding]);
    }

    [Test]
    public async Task GraphQLResponsesAreCompressed()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        client.DefaultRequestHeaders.AcceptEncoding.ParseAdd("br");
        client.DefaultRequestHeaders.Accept.ParseAdd("application/graphql-response+json");

        using var response = await client.PostAsJsonAsync("/graphql", new { query = "{ __typename }" });

        await Assert.That(response.Content.Headers.ContentEncoding).IsEquivalentTo(["br"]);
    }

    [Test]
    public async Task AuthResponsesStayUncompressed()
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, "/auth/setup");

        await Assert.That(await EncodingsAsync(request, "br")).IsEmpty();
    }
}
