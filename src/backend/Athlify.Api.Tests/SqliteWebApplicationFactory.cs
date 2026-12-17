using Microsoft.AspNetCore.Hosting;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.Extensions.DependencyInjection;
using Athlify.Model.Common;
using Athlify.Model.Database;

namespace Athlify.Api.Tests;

/// <summary>
/// Runs the API against a relational SQLite database in memory, for tests that need foreign keys, unique indexes,
/// real SQL translation or the execution strategy of the app, without a server. The schema comes from
/// <c>EnsureCreated</c> because the migrations are specific to PostgreSQL. PostgreSQL-specific row locks,
/// serializable isolation and <c>PostgresException</c> behavior are not exercised by the test suite.
/// </summary>
public class SqliteWebApplicationFactory : MyWebApplicationFactory
{
    private SqliteConnection? _keepAliveConnection;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("Database:AutoMigrate", "false");
        base.ConfigureWebHost(builder);
    }

    protected override void ConfigureDatabase(IServiceCollection services)
    {
        var connectionString = $"Data Source=athlify-tests-{Guid.NewGuid():N};Mode=Memory;Cache=Shared";
        _keepAliveConnection = new SqliteConnection(connectionString);
        _keepAliveConnection.Open();

        RemoveDbContextRegistrations(services);
        services.AddDbContext<AthlifyDbContext>(options => options.UseSqlite(
            connectionString, sqlite => sqlite.ExecutionStrategy(dependencies => new TransactionRefusingExecutionStrategy(dependencies))));

        var schemaOptions = new DbContextOptionsBuilder<AthlifyDbContext>().UseSqlite(connectionString).Options;
        using var schema = new AthlifyDbContext(schemaOptions, new NobodyIsSignedIn());
        schema.Database.EnsureCreated();

        var history = schema.GetService<IHistoryRepository>();
        schema.Database.ExecuteSqlRaw(history.GetCreateIfNotExistsScript());
        foreach (var migration in schema.Database.GetMigrations())
        {
            schema.Database.ExecuteSqlRaw(history.GetInsertScript(new HistoryRow(migration, "10.0.0")));
        }
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        if (disposing)
        {
            _keepAliveConnection?.Dispose();
        }
    }

    /// <summary>
    /// Behaves like the retrying strategy that Aspire enables for Npgsql: it reports that it retries, so EF Core
    /// refuses a user-initiated transaction outside <c>CreateExecutionStrategy().ExecuteAsync</c>. It never retries.
    /// </summary>
    private sealed class TransactionRefusingExecutionStrategy(ExecutionStrategyDependencies dependencies)
        : ExecutionStrategy(dependencies, maxRetryCount: 1, maxRetryDelay: TimeSpan.Zero)
    {
        public override bool RetriesOnFailure => true;

        protected override bool ShouldRetryOn(Exception exception) => false;
    }
}
