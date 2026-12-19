using Athlify.Model.Database;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using System.Net;

namespace Athlify.Api.Tests.Database;

public class DatabaseSchemaTests
{
    /// <summary>A Production host on an empty SQLite database that does not migrate it.</summary>
    private sealed class UnmigratedHost : ProductionWebApplicationFactory
    {
        private readonly string _connectionString = $"Data Source=schema-tests-{Guid.NewGuid()};Mode=Memory;Cache=Shared";
        private SqliteConnection? _keepAlive;

        public CollectingLoggerProvider Log { get; } = new();

        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            base.ConfigureWebHost(builder);
            builder.ConfigureAppConfiguration((_, config) => config.AddInMemoryCollection(
                new Dictionary<string, string?> { ["Database:AutoMigrate"] = "false" }));
            builder.ConfigureServices(services => services.AddSingleton<ILoggerProvider>(Log));
        }

        protected override void ConfigureDatabase(IServiceCollection services)
        {
            _keepAlive = new SqliteConnection(_connectionString);
            _keepAlive.Open();
            RemoveDbContextRegistrations(services);
            services.AddDbContext<AthlifyDbContext>(options => options.UseSqlite(_connectionString));
        }

        protected override void Dispose(bool disposing)
        {
            base.Dispose(disposing);
            _keepAlive?.Dispose();
        }
    }

    private static async Task MarkAllMigrationsAppliedAsync(IServiceProvider services)
    {
        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        var history = db.GetService<IHistoryRepository>();
        await db.Database.ExecuteSqlRawAsync(history.GetCreateIfNotExistsScript());
        foreach (var migration in db.Database.GetMigrations())
        {
            await db.Database.ExecuteSqlRawAsync(history.GetInsertScript(new HistoryRow(migration, "10.0.0")));
        }
    }

    [Test]
    public async Task PendingMigrationsAreLoggedAndKeepTheApplicationUnready()
    {
        await using var factory = new UnmigratedHost();
        using var client = factory.CreateClient();

        using var whilePending = await client.GetAsync("/health/ready");
        using var live = await client.GetAsync("/health/live");
        await MarkAllMigrationsAppliedAsync(factory.Services);
        using var afterMigrating = await client.GetAsync("/health/ready");

        await Assert.That(whilePending.StatusCode).IsEqualTo(HttpStatusCode.ServiceUnavailable);
        await Assert.That(live.StatusCode).IsEqualTo(HttpStatusCode.OK);
        await Assert.That(afterMigrating.StatusCode).IsEqualTo(HttpStatusCode.OK);
        await Assert.That(factory.Log.Entries).Contains(entry => entry.Level == LogLevel.Error && entry.Message.Contains("_AddInitDomainModel2, "));
    }
}
