using Athlify.Api.Database;
using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using System.Net;
using System.Net.Http.Json;
using static Athlify.Api.Tests.GraphQl;

namespace Athlify.Api.Tests;

/// <summary>Account and session changes that meet each other, on PostgreSQL where row locks decide.</summary>
public class SessionRacePostgresTests
{
    [Test]
    public async Task AResetRevokesTheSessionOfALoginThatCommitsMeanwhile()
    {
        Skip.Unless(PostgresWebApplicationFactory.IsConfigured,
            $"Set {PostgresWebApplicationFactory.ConnectionVariable} to run the PostgreSQL tests.");
        await using var factory = new PostgresWebApplicationFactory();
        var admin = await factory.CreateClientForNewUserAsync("ada@example.com", UserRole.Admin);
        await factory.CreateClientForNewUserAsync("mia@example.com");
        var miaId = await GlobalIdAsync(admin, "mia@example.com");
        await using var scope = factory.Services.CreateAsyncScope();
        var connectionString = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>().Database.GetConnectionString()!;
        await using var login = new NpgsqlConnection(connectionString);
        await login.OpenAsync();
        await using var transaction = await login.BeginTransactionAsync();
        await ExecuteAsync(login, """UPDATE "Users" SET "PasswordHash" = "PasswordHash" WHERE "Username" = 'mia@example.com'""");
        await ExecuteAsync(login, """
            INSERT INTO "RefreshTokens" ("Uid", "CreatedAt", "ModifiedAt", "UserId", "TokenHash", "FamilyId", "Created", "CreatedByIp", "ExpiresAt")
            SELECT gen_random_uuid(), now(), now(), "Id", 'meanwhile', gen_random_uuid(), now(), '127.0.0.1', now() + interval '1 day'
            FROM "Users" WHERE "Username" = 'mia@example.com'
            """);

        var reset = DataAsync(admin,
            "mutation($id: ID!) { resetUserPassword(id: $id, input: { newPassword: \"brand-new-pass\" }) { id } }",
            new { id = miaId });
        await WaitUntilBlockedAsync(connectionString, 1);
        await transaction.CommitAsync();
        await reset;

        await using var check = new NpgsqlConnection(connectionString);
        await check.OpenAsync();
        await using var revoked = new NpgsqlCommand(
            """SELECT "Revoked" IS NOT NULL FROM "RefreshTokens" WHERE "TokenHash" = 'meanwhile'""", check);
        await Assert.That((bool)(await revoked.ExecuteScalarAsync())!).IsTrue();
    }

    [Test]
    public async Task AResetRevokesTheSessionOfARefreshThatIsRotatingMeanwhile()
    {
        Skip.Unless(PostgresWebApplicationFactory.IsConfigured,
            $"Set {PostgresWebApplicationFactory.ConnectionVariable} to run the PostgreSQL tests.");
        await using var factory = new PostgresWebApplicationFactory();
        var admin = await factory.CreateClientForNewUserAsync("ada@example.com", UserRole.Admin);
        await factory.CreateClientForNewUserAsync("mia@example.com");
        var miaId = await GlobalIdAsync(admin, "mia@example.com");
        await using var scope = factory.Services.CreateAsyncScope();
        var connectionString = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>().Database.GetConnectionString()!;
        await using var gate = new NpgsqlConnection(connectionString);
        await gate.OpenAsync();
        using var client = factory.CreateClient();
        var cookie = await SignInAsync(client, gate);
        await HoldTokenInsertsAsync(gate);

        var refresh = client.SendAsync(Post("/auth/refresh", cookie));
        await WaitUntilBlockedAsync(connectionString, 1);
        var reset = DataAsync(admin,
            "mutation($id: ID!) { resetUserPassword(id: $id, input: { newPassword: \"brand-new-pass\" }) { id } }",
            new { id = miaId });
        await WaitUntilBlockedAsync(connectionString, 2);
        await ExecuteAsync(gate, "SELECT pg_advisory_unlock(77)");
        using var refreshed = await refresh;
        await reset;

        await using var active = new NpgsqlCommand(
            """SELECT count(*) FROM "RefreshTokens" WHERE "Revoked" IS NULL""", gate);
        await Assert.That(refreshed.StatusCode).IsEqualTo(HttpStatusCode.OK);
        await Assert.That((long)(await active.ExecuteScalarAsync())!).IsEqualTo(0);
    }

    [Test]
    public async Task APasswordChangeDoesNotOverwriteAResetThatCommitsMeanwhile()
    {
        Skip.Unless(PostgresWebApplicationFactory.IsConfigured,
            $"Set {PostgresWebApplicationFactory.ConnectionVariable} to run the PostgreSQL tests.");
        await using var factory = new PostgresWebApplicationFactory();
        var mia = await factory.CreateClientForNewUserAsync("mia@example.com");
        await using var scope = factory.Services.CreateAsyncScope();
        var connectionString = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>().Database.GetConnectionString()!;
        await using var reset = new NpgsqlConnection(connectionString);
        await reset.OpenAsync();
        await ExecuteAsync(reset, $"""
            UPDATE "Users" SET "PasswordHash" = '{HashServiceTests.LegacyHashOfSecret}' WHERE "Username" = 'mia@example.com'
            """);
        await using var transaction = await reset.BeginTransactionAsync();
        await ExecuteAsync(reset, """UPDATE "Users" SET "PasswordHash" = 'set-by-admin' WHERE "Username" = 'mia@example.com'""");

        var change = PostAsync(mia,
            "mutation { updateMe(input: { passwordChange: { currentPassword: \"secret\", newPassword: \"brand-new-pass\" } }) { username } }");
        await WaitUntilBlockedAsync(connectionString, 1);
        await transaction.CommitAsync();
        var result = await change;

        await Assert.That(ErrorCodes(result)).Contains(DomainErrors.CurrentPasswordIncorrectCode);
        await using var stored = new NpgsqlCommand(
            """SELECT "PasswordHash" FROM "Users" WHERE "Username" = 'mia@example.com'""", reset);
        await Assert.That((string)(await stored.ExecuteScalarAsync())!).IsEqualTo("set-by-admin");
    }

    [Test]
    public async Task APasswordChangeIsStoredAfterAConflictingWriteThatKeepsTheHash()
    {
        Skip.Unless(PostgresWebApplicationFactory.IsConfigured,
            $"Set {PostgresWebApplicationFactory.ConnectionVariable} to run the PostgreSQL tests.");
        await using var factory = new PostgresWebApplicationFactory();
        var mia = await factory.CreateClientForNewUserAsync("mia@example.com");
        await using var scope = factory.Services.CreateAsyncScope();
        var connectionString = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>().Database.GetConnectionString()!;
        await using var other = new NpgsqlConnection(connectionString);
        await other.OpenAsync();
        await ExecuteAsync(other, $"""
            UPDATE "Users" SET "PasswordHash" = '{HashServiceTests.LegacyHashOfSecret}' WHERE "Username" = 'mia@example.com'
            """);
        await using var transaction = await other.BeginTransactionAsync();
        await ExecuteAsync(other, """UPDATE "Users" SET "ModifiedAt" = "ModifiedAt" WHERE "Username" = 'mia@example.com'""");

        var change = DataAsync(mia,
            "mutation { updateMe(input: { passwordChange: { currentPassword: \"secret\", newPassword: \"brand-new-pass\" } }) { username } }");
        await WaitUntilBlockedAsync(connectionString, 1);
        await transaction.CommitAsync();
        await change;

        using var client = factory.CreateClient();
        using var login = await client.PostAsJsonAsync("/auth/login", new { username = "mia@example.com", password = "brand-new-pass" });
        await Assert.That(login.StatusCode).IsEqualTo(HttpStatusCode.OK);
    }

    [Test]
    public async Task ALogoutRevokesTheSessionOfARefreshThatIsRotatingMeanwhile()
    {
        Skip.Unless(PostgresWebApplicationFactory.IsConfigured,
            $"Set {PostgresWebApplicationFactory.ConnectionVariable} to run the PostgreSQL tests.");
        await using var factory = new PostgresWebApplicationFactory();
        await factory.CreateClientForNewUserAsync("mia@example.com");
        await using var scope = factory.Services.CreateAsyncScope();
        var connectionString = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>().Database.GetConnectionString()!;
        await using var gate = new NpgsqlConnection(connectionString);
        await gate.OpenAsync();
        using var client = factory.CreateClient();
        var cookie = await SignInAsync(client, gate);
        await HoldTokenInsertsAsync(gate);

        var refresh = client.SendAsync(Post("/auth/refresh", cookie));
        await WaitUntilBlockedAsync(connectionString, 1);
        var logout = client.SendAsync(Post("/auth/logout", cookie));
        await WaitUntilBlockedAsync(connectionString, 2);
        await ExecuteAsync(gate, "SELECT pg_advisory_unlock(77)");
        using var refreshed = await refresh;
        using var loggedOut = await logout;

        await using var active = new NpgsqlCommand(
            """SELECT count(*) FROM "RefreshTokens" WHERE "Revoked" IS NULL""", gate);
        await Assert.That(refreshed.StatusCode).IsEqualTo(HttpStatusCode.OK);
        await Assert.That(loggedOut.StatusCode).IsEqualTo(HttpStatusCode.OK);
        await Assert.That((long)(await active.ExecuteScalarAsync())!).IsEqualTo(0);
    }

    [Test]
    [Arguments("mutation($id: ID!) { updateUser(id: $id, input: { role: ADMIN }) { id } }")]
    [Arguments("mutation($id: ID!) { deleteUser(id: $id) }")]
    public async Task AnAccountChangeTakesTheUserRowBeforeItsTokens(string mutation)
    {
        Skip.Unless(PostgresWebApplicationFactory.IsConfigured,
            $"Set {PostgresWebApplicationFactory.ConnectionVariable} to run the PostgreSQL tests.");
        await using var factory = new PostgresWebApplicationFactory();
        var admin = await factory.CreateClientForNewUserAsync("ada@example.com", UserRole.Admin);
        await factory.CreateClientForNewUserAsync("mia@example.com");
        var miaId = await GlobalIdAsync(admin, "mia@example.com");
        await using var scope = factory.Services.CreateAsyncScope();
        var connectionString = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>().Database.GetConnectionString()!;
        await using var refresh = new NpgsqlConnection(connectionString);
        await refresh.OpenAsync();
        using var client = factory.CreateClient();
        await SignInAsync(client, refresh);
        await using var transaction = await refresh.BeginTransactionAsync();
        await ExecuteAsync(refresh, """UPDATE "Users" SET "ModifiedAt" = "ModifiedAt" WHERE "Username" = 'mia@example.com'""");

        var change = DataAsync(admin, mutation, new { id = miaId });
        await WaitUntilBlockedAsync(connectionString, 1);
        await ExecuteAsync(refresh, """SELECT 1 FROM "RefreshTokens" FOR UPDATE NOWAIT""");
        await transaction.CommitAsync();
        await change;
    }

    private async Task<string> SignInAsync(HttpClient client, NpgsqlConnection connection)
    {
        await ExecuteAsync(connection, $"""
            UPDATE "Users" SET "PasswordHash" = '{HashServiceTests.LegacyHashOfSecret}' WHERE "Username" = 'mia@example.com'
            """);
        using var login = await client.PostAsJsonAsync("/auth/login", new { username = "mia@example.com", password = "secret" });
        return login.Headers.GetValues("Set-Cookie").Single().Split(';', 2)[0];
    }

    private Task HoldTokenInsertsAsync(NpgsqlConnection gate) =>
        ExecuteAsync(gate, """
            CREATE FUNCTION wait_at_gate() RETURNS trigger LANGUAGE plpgsql AS $$
            BEGIN PERFORM pg_advisory_xact_lock(77); RETURN NEW; END $$;
            CREATE TRIGGER gate BEFORE INSERT ON "RefreshTokens" FOR EACH ROW EXECUTE FUNCTION wait_at_gate();
            SELECT pg_advisory_lock(77);
            """);

    private HttpRequestMessage Post(string path, string cookie)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, path);
        request.Headers.Add("Cookie", cookie);
        return request;
    }

    private async Task ExecuteAsync(NpgsqlConnection connection, string sql)
    {
        await using var command = new NpgsqlCommand(sql, connection);
        await command.ExecuteNonQueryAsync();
    }

    private async Task WaitUntilBlockedAsync(string connectionString, int sessions)
    {
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync();
        await using var command = new NpgsqlCommand(
            "SELECT count(*) FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock'",
            connection);
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(30));
        while ((long)(await command.ExecuteScalarAsync(timeout.Token))! < sessions)
        {
            await Task.Delay(50, timeout.Token);
        }
    }
}
