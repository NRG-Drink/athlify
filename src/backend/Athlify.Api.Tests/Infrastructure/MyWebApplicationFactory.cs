using Athlify.Model.Database;
using Athlify.Model.Users;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Logging;
using TUnit.AspNetCore;

namespace Athlify.Api.Tests.Infrastructure;

public class MyWebApplicationFactory : TestWebApplicationFactory<Program>
{
    /// <summary>Satisfies Aspire's startup check; the test host replaces the provider.</summary>
    private const string UnusedConnectionString = "Host=localhost;Database=unused";

    public CollectingLoggerProvider Log { get; } = new();

    protected override void ConfigureStartupConfiguration(IConfigurationBuilder configurationBuilder)
    {
        base.ConfigureStartupConfiguration(configurationBuilder);

        configurationBuilder.AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["ConnectionStrings:postgres-db"] = UnusedConnectionString,
        });
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.ConfigureAppConfiguration((context, config) =>
        {
        });

        builder.ConfigureServices(services =>
        {
            ConfigureDatabase(services);
            services.AddSingleton<ILoggerProvider>(Log);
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
