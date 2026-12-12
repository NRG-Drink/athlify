using Athlify.Api.Database;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using System.Collections.Concurrent;
using System.Net;
using Athlify.Model.Common;
using Athlify.Model.Database;

namespace Athlify.Api.Tests;

public class DatabaseSchemaTests
{
    private sealed class ErrorLog : ILoggerProvider, ILogger
    {
        public ConcurrentQueue<string> Errors { get; } = new();

        public ILogger CreateLogger(string categoryName) => this;

        public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;

        public bool IsEnabled(LogLevel logLevel) => true;

        public void Log<TState>(
            LogLevel logLevel,
            EventId eventId,
            TState state,
            Exception? exception,
            Func<TState, Exception?, string> formatter)
        {
            if (logLevel == LogLevel.Error)
            {
                Errors.Enqueue(formatter(state, exception));
            }
        }

        public void Dispose()
        {
        }
    }

    /// <summary>A Production host on an empty SQLite database that does not migrate it.</summary>
    private sealed class UnmigratedHost : ProductionWebApplicationFactory
    {
        private readonly string _connectionString = $"Data Source=schema-tests-{Guid.NewGuid()};Mode=Memory;Cache=Shared";
        private SqliteConnection? _keepAlive;

        public ErrorLog Log { get; } = new();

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

    /// <summary>Records every migration as applied without running its PostgreSQL statements.</summary>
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
        await Assert.That(factory.Log.Errors).Contains(error => error.Contains("_AddInitDomainModel2, "));
    }
}
