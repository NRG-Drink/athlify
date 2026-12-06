using Athlify.Api.Database;
using Athlify.Api.Domain.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using System.Net;
using System.Net.Http.Json;

namespace Athlify.Api.Tests;

/// <summary>The upgrade of a legacy password hash on PostgreSQL, with the retrying execution strategy of the app.</summary>
public class PasswordUpgradePostgresTests
{
    [Test]
    public async Task LoginRewritesALegacyHash()
    {
        Skip.Unless(PostgresWebApplicationFactory.IsConfigured,
            $"Set {PostgresWebApplicationFactory.ConnectionVariable} to run the PostgreSQL tests.");
        await using var factory = new PostgresWebApplicationFactory();
        await factory.CreateClientForNewUserAsync("mia@example.com");
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        var users = scope.ServiceProvider.GetRequiredService<AdminUsers>().All(db);
        await users.Where(u => u.Username == "mia@example.com")
            .ExecuteUpdateAsync(setters => setters.SetProperty(u => u.PasswordHash, HashServiceTests.LegacyHashOfSecret));
        using var client = factory.CreateClient();

        using var first = await client.PostAsJsonAsync("/auth/login", new { username = "mia@example.com", password = "secret" });
        var stored = await users.AsNoTracking().SingleAsync(u => u.Username == "mia@example.com");
        using var second = await client.PostAsJsonAsync("/auth/login", new { username = "mia@example.com", password = "secret" });

        await Assert.That(first.StatusCode).IsEqualTo(HttpStatusCode.OK);
        await Assert.That(stored.PasswordHash).IsNotEqualTo(HashServiceTests.LegacyHashOfSecret);
        await Assert.That(second.StatusCode).IsEqualTo(HttpStatusCode.OK);
    }
}
