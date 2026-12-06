using Athlify.Api.Database;
using Athlify.Api.Domain.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql;

namespace Athlify.Api.Tests;

/// <summary>The migration that renames the vehicle tables and columns to bike keeps the data and the constraints.</summary>
public class BikeRenameMigrationPostgresTests
{
    private const string MigrationBefore = "20261205152655_AddWahooSkippedWorkouts";
    private const string MigrationRename = "20261206155328_RenameVehicleToBike";

    private const string SeedVehicleData = """
        INSERT INTO "Users" ("FirstName", "LastName", "Language", "Role", "Uid", "CreatedAt", "ModifiedAt")
        VALUES ('Mia', 'Muster', 'de', 'User', gen_random_uuid(), now(), now());
        INSERT INTO "Vehicles" ("Uid", "CreatedAt", "ModifiedAt", "UserId", "Brand", "Model", "Source")
        VALUES (gen_random_uuid(), now(), now(), 1, 'Canyon', 'Aeroad', 'Manual');
        INSERT INTO "Gadgets" ("Uid", "CreatedAt", "ModifiedAt", "UserId", "Brand", "Model", "Source")
        VALUES (gen_random_uuid(), now(), now(), 1, 'Wahoo', 'Elemnt', 'Manual');
        INSERT INTO "Tags" ("UserId", "Name", "NormalizedName", "Uid", "CreatedAt", "ModifiedAt")
        VALUES (1, 'Race', 'RACE', gen_random_uuid(), now(), now());
        INSERT INTO "VehicleGadgets" ("VehiclesId", "GadgetsId") VALUES (1, 1);
        INSERT INTO "VehicleTags" ("VehiclesId", "TagsId") VALUES (1, 1);
        INSERT INTO "VehiclePhotos" ("VehicleId", "UserId", "ContentType", "Data") VALUES (1, 1, 'image/png', '\x89504e47');
        INSERT INTO "Activities" ("UserId", "VehicleId", "Date", "Type", "Time", "Distance", "Source", "Uid", "CreatedAt", "ModifiedAt")
        VALUES (1, 1, now(), 'Road', 3600, 42.5, 'Manual', gen_random_uuid(), now(), now());
        INSERT INTO "MaintenanceCycles" ("UserId", "VehicleId", "Name", "Uid", "CreatedAt", "ModifiedAt")
        VALUES (1, 1, 'Chain', gen_random_uuid(), now(), now());
        """;

    private const string CountBikeData = """
        SELECT (SELECT count(*) FROM "Bikes" b JOIN "BikePhotos" p ON p."BikeId" = b."Id"
                  JOIN "BikeGadgets" g ON g."BikesId" = b."Id" JOIN "BikeTags" t ON t."BikesId" = b."Id"
                  JOIN "Activities" a ON a."BikeId" = b."Id" JOIN "MaintenanceCycles" m ON m."BikeId" = b."Id"
                  WHERE b."Brand" = 'Canyon')
        """;

    [Test]
    public async Task RenamingKeepsTheDataAndCanBeUndone()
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
            await ExecuteAsync(connectionString, SeedVehicleData);
            await migrator.MigrateAsync(MigrationRename);

            await Assert.That(await ScalarAsync(connectionString, CountBikeData)).IsEqualTo(1L);
            await Assert.That(await ScalarAsync(connectionString,
                    "SELECT count(*) FROM information_schema.tables WHERE table_name LIKE 'Vehicle%'"))
                .IsEqualTo(0L);
            await Assert.That(await ScalarAsync(connectionString,
                    "SELECT count(*) FROM pg_indexes WHERE schemaname = 'public' AND indexname ILIKE '%vehicle%'"))
                .IsEqualTo(0L);
            await Assert.That(await ScalarAsync(connectionString,
                    "SELECT count(*) FROM pg_constraint WHERE conname ILIKE '%vehicle%' AND conname NOT LIKE '%not_null'"))
                .IsEqualTo(0L);
            await Assert.That((await db.Database.GetAppliedMigrationsAsync()).Last()).IsEqualTo(MigrationRename);

            await migrator.MigrateAsync(MigrationBefore);

            await Assert.That(await ScalarAsync(connectionString,
                    "SELECT count(*) FROM \"Vehicles\" v JOIN \"Activities\" a ON a.\"VehicleId\" = v.\"Id\""))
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
