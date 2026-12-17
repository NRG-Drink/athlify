using Athlify.Api.Domain.Common;
using Microsoft.AspNetCore.Hosting;
using System.Net;
using TUnit.AspNetCore;

namespace Athlify.Api.Tests;

/// <summary>Production host that serves a temporary web root, as the Docker image serves the built SPA.</summary>
public class WebRootWebApplicationFactory : ProductionWebApplicationFactory
{
    private const string RobotsTxt = "User-agent: *\nDisallow: /\n";
    private const string IndexHtml = "<!doctype html><html><body><div id=\"root\"></div></body></html>";

    private static readonly string WebRoot = CreateWebRoot();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseWebRoot(WebRoot);
        base.ConfigureWebHost(builder);
    }

    private static string CreateWebRoot()
    {
        var webRoot = Path.Combine(Path.GetTempPath(), $"athlify-wwwroot-{Guid.NewGuid()}");
        Directory.CreateDirectory(webRoot);
        File.WriteAllText(Path.Combine(webRoot, "index.html"), IndexHtml);
        File.WriteAllText(Path.Combine(webRoot, "robots.txt"), RobotsTxt);
        return webRoot;
    }
}

public class SearchEngineBlockingTests : WebApplicationTest<WebRootWebApplicationFactory, Program>
{
    [Test]
    [Arguments("/robots.txt")]
    [Arguments("/")]
    [Arguments("/dashboard")]
    [Arguments("/activities/calendar")]
    [Arguments("/graphql")]
    [Arguments("/health/live")]
    [Arguments("/sitemap.xml")]
    [Arguments("/api/unknown")]
    public async Task EveryResponseCarriesTheNoIndexHeader(string path)
    {
        using var client = Factory.CreateClient();

        using var response = await client.GetAsync(path);

        await Assert.That(response.Headers.GetValues("X-Robots-Tag")).Contains(SearchEngineBlocking.RobotsTagValue);
    }

    [Test]
    public async Task HeadRequestsCarryTheNoIndexHeader()
    {
        using var client = Factory.CreateClient();
        using var request = new HttpRequestMessage(HttpMethod.Head, "/robots.txt");

        using var response = await client.SendAsync(request);

        await Assert.That(response.Headers.GetValues("X-Robots-Tag")).Contains(SearchEngineBlocking.RobotsTagValue);
    }

    [Test]
    public async Task GraphQlRejectsAnonymousRequestsAndStillCarriesTheHeader()
    {
        using var client = Factory.CreateClient();

        using var response = await client.PostAsync("/graphql", new StringContent("{}"));

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.Unauthorized);
        await Assert.That(response.Headers.GetValues("X-Robots-Tag")).Contains(SearchEngineBlocking.RobotsTagValue);
    }

    [Test]
    public async Task RobotsTxtDisallowsEverything()
    {
        using var client = Factory.CreateClient();

        using var response = await client.GetAsync("/robots.txt");

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.OK);
        await Assert.That(response.Content.Headers.ContentType?.MediaType).IsEqualTo("text/plain");
        await Assert.That(await response.Content.ReadAsStringAsync()).Contains("Disallow: /");
    }

    [Test]
    [Arguments("/")]
    [Arguments("/dashboard")]
    [Arguments("/activities/calendar")]
    public async Task ExtensionlessPathsReceiveTheSpaShell(string path)
    {
        using var client = Factory.CreateClient();

        using var response = await client.GetAsync(path);

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.OK);
        await Assert.That(await response.Content.ReadAsStringAsync()).Contains("<div id=\"root\">");
    }

    [Test]
    [Arguments("/sitemap.xml")]
    [Arguments("/llms.txt")]
    [Arguments("/assets/missing.js")]
    [Arguments("/api")]
    [Arguments("/api/unknown")]
    public async Task MissingFilesAndUnknownApiPathsAreNotFound(string path)
    {
        using var client = Factory.CreateClient();

        using var response = await client.GetAsync(path);

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.NotFound);
    }
}
