using Microsoft.AspNetCore.Hosting;
using System.Net;
using TUnit.AspNetCore;

namespace Athlify.Api.Tests;

public class ProductionWebApplicationFactory : MyWebApplicationFactory
{
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Production");
        base.ConfigureWebHost(builder);
    }
}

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
}
