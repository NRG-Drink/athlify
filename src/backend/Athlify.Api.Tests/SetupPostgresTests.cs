using System.Net;
using Microsoft.AspNetCore.Hosting;
using System.Net.Http.Json;
using Athlify.Api.Database;
using Athlify.Api.Domain.Auth;
using Athlify.Api.Domain.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Athlify.Api.Tests;

/// <summary>The first-run setup on PostgreSQL, where the advisory lock and the retrying execution strategy apply.</summary>
public class SetupPostgresTests
{
    /// <summary>A host outside Development: nobody provisions an Administrator, so the instance starts uninitialized.</summary>
    private sealed class FreshInstanceHost : PostgresWebApplicationFactory
    {
        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            base.ConfigureWebHost(builder);
            builder.UseEnvironment("Production");
            builder.UseSigningKey("setup-test-signing-key-of-at-least-32-bytes");
        }
    }

    [Test]
    public async Task SimultaneousSetupRequestsCreateExactlyOneAdministrator()
    {
        Skip.Unless(PostgresWebApplicationFactory.IsConfigured,
            $"Set {PostgresWebApplicationFactory.ConnectionVariable} to run the PostgreSQL tests.");
        await using var factory = new FreshInstanceHost();
        using var client = factory.CreateClient();
        await using (var setupScope = factory.Services.CreateAsyncScope())
        {
            await setupScope.ServiceProvider.GetRequiredService<AthlifyDbContext>().Database.EnsureCreatedAsync();
        }

        var token = factory.Services.GetRequiredService<SetupState>().Token;

        var responses = await Task.WhenAll(Enumerable.Range(0, 8).Select(i => client.PostAsJsonAsync("/auth/setup", new
        {
            token,
            username = $"admin{i}",
            firstName = "Ada",
            lastName = "Lovelace",
            password = "a-long-enough-password",
        })));

        var statuses = responses.Select(r => r.StatusCode).ToArray();
        await Assert.That(statuses.Count(s => s == HttpStatusCode.Created)).IsEqualTo(1);
        await Assert.That(statuses.Count(s => s == HttpStatusCode.Conflict)).IsEqualTo(7);
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        var admins = await db.Users.IgnoreQueryFilters([AthlifyDbContext.OwnerFilter])
            .CountAsync(u => u.Role == UserRole.Admin);
        await Assert.That(admins).IsEqualTo(1);
    }
}
