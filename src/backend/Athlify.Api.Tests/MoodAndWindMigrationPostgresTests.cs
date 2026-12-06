using Athlify.Api.Database;
using Athlify.Api.Domain.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql;

namespace Athlify.Api.Tests;

/// <summary>The migration that turns mood and wind into integers maps every stored name to its number and back.</summary>
public class MoodAndWindMigrationPostgresTests
{
    private const string MigrationBefore = "20261206161708_AddActivityName";
    private const string MigrationIntegers = "MoodAndWindAsIntegers";

    [Test]
    public async Task EveryMoodAndWindNameBecomesItsNumberAndBack()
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
                INSERT INTO "Activities" ("UserId", "Description", "Mood", "Wind", "Date", "Type", "Time", "Distance", "Source", "Uid", "CreatedAt", "ModifiedAt")
                SELECT 1, v.name, v.mood, v.wind, now(), 'Road', 3600, 42.5, 'Manual', gen_random_uuid(), now(), now()
                FROM (VALUES
                    ('one', 'VeryBad', 'Calm'), ('two', 'Bad', 'Light'), ('three', 'Neutral', 'Moderate'),
                    ('four', 'Good', 'Strong'), ('five', 'VeryGood', 'Stormy'), ('none', NULL, NULL)) AS v(name, mood, wind);
                """);
            await migrator.MigrateAsync(MigrationIntegers);

            await Assert.That(await ScalarAsync(connectionString, """
                    SELECT string_agg("Description" || ':' || coalesce("Mood"::text, '-') || ':' || coalesce("Wind"::text, '-'), ',' ORDER BY "Description")
                    FROM "Activities"
                    """))
                .IsEqualTo("five:5:5,four:4:4,none:-:-,one:1:1,three:3:3,two:2:2");

            await migrator.MigrateAsync(MigrationBefore);

            await Assert.That(await ScalarAsync(connectionString, """
                    SELECT string_agg("Description" || ':' || coalesce("Mood", '-') || ':' || coalesce("Wind", '-'), ',' ORDER BY "Description")
                    FROM "Activities"
                    """))
                .IsEqualTo("five:VeryGood:Stormy,four:Good:Strong,none:-:-,one:VeryBad:Calm,three:Neutral:Moderate,two:Bad:Light");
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
