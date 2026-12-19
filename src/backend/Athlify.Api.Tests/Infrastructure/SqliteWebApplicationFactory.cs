using Athlify.Model.Database;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.DependencyInjection;

namespace Athlify.Api.Tests.Infrastructure;

/// <summary>Test host on an in-memory SQLite database, created with <c>EnsureCreated</c>.</summary>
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

    /// <summary>Claims to retry like the Npgsql strategy, so EF Core refuses unwrapped transactions.</summary>
    private sealed class TransactionRefusingExecutionStrategy(ExecutionStrategyDependencies dependencies)
        : ExecutionStrategy(dependencies, maxRetryCount: 1, maxRetryDelay: TimeSpan.Zero)
    {
        public override bool RetriesOnFailure => true;

        protected override bool ShouldRetryOn(Exception exception) => false;
    }
}
