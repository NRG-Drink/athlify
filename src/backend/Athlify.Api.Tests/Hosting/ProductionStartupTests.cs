using Microsoft.Extensions.Options;
using System.Net;
using TUnit.AspNetCore;

namespace Athlify.Api.Tests.Hosting;

[Category("#Unit")]
[Category("Platform")]
public class ProductionStartupTests : WebApplicationTest<ProductionWebApplicationFactory, Program>
{
    [Test]
    [Arguments("/health/live")]
    [Arguments("/health/ready")]
    public async Task HealthEndpointsAreServedInProduction(string path)
    {
        using var client = Factory.CreateClient();

        using var response = await client.GetAsync(path);

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.OK);
    }

    [Test]
    [Arguments("")]
    [Arguments("too-short")]
    [Arguments("ReplaceThisWithASecretKeyOfAtLeast32Bytes!")]
    public async Task StartupFailsWithAnUnusableSigningKey(string signingKey)
    {
        await using var production = new ProductionWebApplicationFactory();
        await using var factory = production.WithWebHostBuilder(builder => builder.UseSigningKey(signingKey));

        var exception = await Assert.That(() => factory.CreateClient()).Throws<OptionsValidationException>();

        await Assert.That(exception!.Message).Contains("Jwt__SigningKey");
    }
}
