using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Athlify.Api.Tests.Hosting;

[Category("#Unit")]
[Category("Platform")]
public sealed class ConfigurationStartupTests
{
    [Test]
    [Arguments("GraphQl:MaxPageSize", "0", "GraphQl")]
    [Arguments("GraphQl:DefaultPageSize", "500", "GraphQl")]
    [Arguments("VehiclePhotos:MaxFileSizeBytes", "0", "VehiclePhotos")]
    [Arguments("Auth:RefreshCookieName", "bad name", "Auth")]
    [Arguments("PasswordPolicy:MinLength", "300", "PasswordPolicy")]
    [Arguments("Jwt:LifetimeMinutes", "0", "Jwt")]
    [Arguments("Jwt:ClockSkewSeconds", "-1", "Jwt")]
    public async Task StartupFailsWithAnInvalidValueAndNamesTheSection(string key, string value, string section)
    {
        await using var baseFactory = new MyWebApplicationFactory();
        await using var factory = baseFactory.WithWebHostBuilder(builder =>
            builder.ConfigureAppConfiguration((_, config) =>
                config.AddInMemoryCollection(new Dictionary<string, string?> { [key] = value })));

        var exception = await Assert.That(() => factory.CreateClient()).Throws<Exception>();

        await Assert.That(exception!.ToString()).Contains(section);
    }

    [Test]
    public async Task StartupAcceptsOverridesAndAnEmptyCookieName()
    {
        await using var baseFactory = new MyWebApplicationFactory();
        await using var factory = baseFactory.WithWebHostBuilder(builder =>
            builder.ConfigureAppConfiguration((_, config) =>
                config.AddInMemoryCollection(new Dictionary<string, string?>
                {
                    ["GraphQl:MaxPageSize"] = "50",
                    ["GraphQl:DefaultPageSize"] = "10",
                    ["VehiclePhotos:MaxFileSizeBytes"] = "1048576",
                    ["Auth:RefreshCookieName"] = "",
                })));

        using var client = factory.CreateClient();
        using var response = await client.GetAsync("/health/live");

        await Assert.That(response.IsSuccessStatusCode).IsTrue();
    }

    [Test]
    public async Task MigrationsAreAppliedAtStartupByDefaultInProduction()
    {
        await using var factory = new ProductionWebApplicationFactory();

        var configuration = factory.Services.GetRequiredService<IConfiguration>();

        await Assert.That(configuration.GetValue<bool>("Database:AutoMigrate")).IsTrue();
    }
}
