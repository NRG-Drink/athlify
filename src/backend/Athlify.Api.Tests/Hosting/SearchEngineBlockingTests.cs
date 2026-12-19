using Athlify.Api.Hosting;
using System.Net;
using TUnit.AspNetCore;

namespace Athlify.Api.Tests.Hosting;

[Category("#Internal")]
[Category("Platform")]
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

        await Assert.That(response.Headers.GetValues("X-Robots-Tag")).Contains(SearchEngineBlockingExtensions.RobotsTagValue);
    }

    [Test]
    public async Task HeadRequestsCarryTheNoIndexHeader()
    {
        using var client = Factory.CreateClient();
        using var request = new HttpRequestMessage(HttpMethod.Head, "/robots.txt");

        using var response = await client.SendAsync(request);

        await Assert.That(response.Headers.GetValues("X-Robots-Tag")).Contains(SearchEngineBlockingExtensions.RobotsTagValue);
    }

    [Test]
    public async Task GraphQlRejectsAnonymousRequestsAndStillCarriesTheHeader()
    {
        using var client = Factory.CreateClient();

        using var response = await client.PostAsync("/graphql", new StringContent("{}"));

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.Unauthorized);
        await Assert.That(response.Headers.GetValues("X-Robots-Tag")).Contains(SearchEngineBlockingExtensions.RobotsTagValue);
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
