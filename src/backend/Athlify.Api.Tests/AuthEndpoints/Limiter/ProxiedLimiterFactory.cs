using Microsoft.AspNetCore.Hosting;

namespace Athlify.Api.Tests.AuthEndpoints.Limiter;

/// <summary>An installation behind a reverse proxy, with forwarded headers switched on.</summary>
public sealed class ProxiedLimiterFactory : LimiterFactory
{
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.UseSetting("FORWARDEDHEADERS_ENABLED", "true");
    }
}
