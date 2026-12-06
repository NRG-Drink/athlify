using Athlify.Api.Database;
using Athlify.Api.Domain.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql;

namespace Athlify.Api.Tests;

/// <summary>The migration that adds the activity name keeps the existing activities and leaves their name empty.</summary>
public class ActivityNameMigrationPostgresTests
{
    private const string MigrationBefore = "20261206155328_RenameVehicleToBike";
    private const string MigrationAddName = "AddActivityName";

    [Test]
    public async Task ExistingActivitiesGetAnEmptyNameAndTheMigrationCanBeUndone()
    {
        Skip.Unless(PostgresWebApplicationFactory.IsConfigured,
            $"Set {PostgresWebApplicationFactory.ConnectionVariable} to run the PostgreSQL tests.");
        var adminConnectionString = Environment.GetEnvironmentVariable(PostgresWebApplicationFactory.ConnectionVariable)!;
        var databaseName = $"athlify_tests_{Guid.NewGuid():N}";
        await ExecuteAsync(adminConnectionString, $"CREATE DATABASE \"{databaseName}\"");
        try
        {
            var connectionString = new NpgsqlConnectionStringBuilder(adminConnectionString) { Database = databaseName }
                .ConnectionString;
            await using var db = new AthlifyDbContext(
                new DbContextOptionsBuilder<AthlifyDbContext>().UseNpgsql(connectionString).Options, new NoUser());
            var migrator = db.GetService<IMigrator>();

            await migrator.MigrateAsync(MigrationBefore);
            await ExecuteAsync(connectionString, """
                INSERT INTO "Users" ("FirstName", "LastName", "Language", "Role", "Uid", "CreatedAt", "ModifiedAt")
                VALUES ('Mia', 'Muster', 'de', 'User', gen_random_uuid(), now(), now());
                INSERT INTO "Activities" ("UserId", "Description", "Date", "Type", "Time", "Distance", "Source", "Uid", "CreatedAt", "ModifiedAt")
                VALUES (1, 'Feierabendrunde', now(), 'Road', 3600, 42.5, 'Manual', gen_random_uuid(), now(), now());
                """);
            await migrator.MigrateAsync(MigrationAddName);

            await Assert.That(await ScalarAsync(connectionString,
                    "SELECT count(*) FROM \"Activities\" WHERE \"Name\" IS NULL AND \"Description\" = 'Feierabendrunde'"))
                .IsEqualTo(1L);
            await Assert.That(await ScalarAsync(connectionString,
                    "SELECT character_maximum_length FROM information_schema.columns WHERE table_name = 'Activities' AND column_name = 'Name'"))
                .IsEqualTo(150);

            await migrator.MigrateAsync(MigrationBefore);

            await Assert.That(await ScalarAsync(connectionString,
                    "SELECT count(*) FROM \"Activities\" WHERE \"Description\" = 'Feierabendrunde'"))
                .IsEqualTo(1L);
        }
        finally
        {
            await ExecuteAsync(adminConnectionString, $"DROP DATABASE IF EXISTS \"{databaseName}\" WITH (FORCE)");
        }
    }

    private static async Task ExecuteAsync(string connectionString, string sql)
    {
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync();
        await using var command = new NpgsqlCommand(sql, connection);
        await command.ExecuteNonQueryAsync();
    }

    private static async Task<object?> ScalarAsync(string connectionString, string sql)
    {
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync();
        await using var command = new NpgsqlCommand(sql, connection);
        return await command.ExecuteScalarAsync();
    }

    private sealed class NoUser : ICurrentUser
    {
        public int? UserId => null;
    }
}
