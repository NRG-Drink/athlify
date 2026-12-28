using Athlify.Api.Hosting;
using System.Net;
using TUnit.AspNetCore;

namespace Athlify.Api.Tests.Hosting;

[Category("#Internal")]
[Category("Platform")]
public class FrontendFilesTests : WebApplicationTest<WebRootWebApplicationFactory, Program>
{
    [Test]
    [Arguments("/")]
    [Arguments("/dashboard")]
    [Arguments("/index.html")]
    [Arguments("/sw.js")]
    [Arguments("/manifest.webmanifest")]
    public async Task UnversionedShellFilesAreRevalidated(string path)
    {
        using var client = Factory.CreateClient();

        using var response = await client.GetAsync(path);

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.OK);
        await Assert.That(response.Headers.CacheControl?.ToString()).IsEqualTo(FrontendFilesExtensions.RevalidateCacheControl);
    }

    [Test]
    public async Task HashedBuildFilesAreCachedForGood()
    {
        using var client = Factory.CreateClient();

        using var response = await client.GetAsync("/assets/index-abc123.js");

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.OK);
        await Assert.That(response.Headers.CacheControl?.ToString())
            .IsEqualTo("public, max-age=31536000, immutable");
    }

    [Test]
    public async Task AMissingBuildFileIsNotCached()
    {
        using var client = Factory.CreateClient();

        using var response = await client.GetAsync("/assets/index-gone.js");

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.NotFound);
        await Assert.That(response.Headers.CacheControl?.MaxAge).IsNull();
    }

    [Test]
    public async Task TheManifestHasItsOwnMediaType()
    {
        using var client = Factory.CreateClient();

        using var response = await client.GetAsync("/manifest.webmanifest");

        await Assert.That(response.Content.Headers.ContentType?.MediaType).IsEqualTo("application/manifest+json");
    }
}
