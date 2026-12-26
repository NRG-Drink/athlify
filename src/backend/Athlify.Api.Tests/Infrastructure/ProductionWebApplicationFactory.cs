using Microsoft.AspNetCore.Hosting;

namespace Athlify.Api.Tests.Infrastructure;

public class ProductionWebApplicationFactory : MyWebApplicationFactory
{
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Production");
        builder.UseSigningKey("production-test-signing-key-of-at-least-32-bytes");
        base.ConfigureWebHost(builder);
    }
}
