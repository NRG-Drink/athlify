using Athlify.Model.Database;
using Athlify.Model.Users;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using TUnit.AspNetCore;

namespace Athlify.Api.Tests;

// TUnit Docs: https://tunit.dev/docs/examples/aspnet

public class MyWebApplicationFactory : TestWebApplicationFactory<Program>
{
    // Runs before Program.cs (https://tunit.dev/docs/examples/aspnet#why-does-my-test-configuration-not-override-the-factory)
    protected override void ConfigureStartupConfiguration(IConfigurationBuilder configurationBuilder)
    {
        base.ConfigureStartupConfiguration(configurationBuilder);

        // Program.cs registers the DbContext through Aspire, which validates this key at startup.
        // The value is never used to connect: the test host replaces the provider
        // (InMemory by default, SQLite for relational tests).
        configurationBuilder.AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["ConnectionStrings:postgres-db"] = "Host=localhost;Database=unused",
        });
    }

    // Runs after Program.cs (https://tunit.dev/docs/examples/aspnet#why-does-my-test-configuration-not-override-the-factory)
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.ConfigureAppConfiguration((context, config) =>
        {
        });

        builder.ConfigureServices(services =>
        {
            ConfigureDatabase(services);
            services.RemoveAll<ICurrentUser>();
            services.AddScoped<ICurrentUser, TestCurrentUser>();
            services.AddAuthentication(options =>
                {
                    options.DefaultScheme = TestAuthHandler.SchemeName;
                    options.DefaultAuthenticateScheme = TestAuthHandler.SchemeName;
                    options.DefaultChallengeScheme = TestAuthHandler.SchemeName;
                })
                .AddScheme<AuthenticationSchemeOptions, TestAuthHandler>(TestAuthHandler.SchemeName, _ => { });
        });

        base.ConfigureWebHost(builder);
    }

    public Task<HttpClient> CreateClientForNewUserAsync(string username, UserRole role = UserRole.User)
        => Services.CreateClientForNewUserAsync(CreateClient, username, role);

    /// <summary>
    /// Replaces the production database provider. The default is EF Core InMemory, which needs no server but ignores
    /// transactions and constraints; use <see cref="SqliteWebApplicationFactory"/> when tests need relational behavior.
    /// </summary>
    protected virtual void ConfigureDatabase(IServiceCollection services)
    {
        RemoveDbContextRegistrations(services);

        var databaseName = $"athlify-tests-{Guid.NewGuid()}";
        services.AddDbContext<AthlifyDbContext>(options => options
            .UseInMemoryDatabase(databaseName)
            .ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning)));
    }

    protected static void RemoveDbContextRegistrations(IServiceCollection services)
    {
        var registrations = services
            .Where(d => d.ServiceType == typeof(AthlifyDbContext)
                || d.ServiceType.GenericTypeArguments.Contains(typeof(AthlifyDbContext)))
            .ToList();
        foreach (var registration in registrations)
        {
            services.Remove(registration);
        }
    }
}
