using Athlify.Api.Database;
using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using TUnit.Core;
using static Athlify.Api.Tests.GraphQl;

namespace Athlify.Api.Tests;

/// <summary>Concurrent admin changes on PostgreSQL, where the serializable transaction of a role change is enforced.</summary>
public class UserAdminPostgresTests
{
    private const string UpdateUser = """
        mutation($id: ID!, $input: UpdateUserInput!) {
          updateUser(id: $id, input: $input) { id role }
        }
        """;

    [Test]
    public async Task ConcurrentDemotionsOfTwoAdministratorsLeaveOneAdministrator()
    {
        Skip.Unless(PostgresWebApplicationFactory.IsConfigured,
            $"Set {PostgresWebApplicationFactory.ConnectionVariable} to run the PostgreSQL tests.");
        await using var factory = new PostgresWebApplicationFactory();

        await DemoteSeededAdministratorsAsync(factory);
        var ada = await factory.CreateClientForNewUserAsync("ada@example.com", UserRole.Admin);
        var bo = await factory.CreateClientForNewUserAsync("bo@example.com", UserRole.Admin);
        var adaId = await GlobalIdAsync(ada, "ada@example.com");
        var boId = await GlobalIdAsync(ada, "bo@example.com");

        var results = await Task.WhenAll(
            PostAsync(ada, UpdateUser, new { id = boId, input = new { role = "USER" } }),
            PostAsync(bo, UpdateUser, new { id = adaId, input = new { role = "USER" } }));

        var rejected = results.Count(root =>
            ErrorCodes(root).Intersect([DomainErrors.ForbiddenCode, DomainErrors.LastAdminCode]).Any());
        await Assert.That(rejected).IsEqualTo(1);
        await Assert.That(await CountAdministratorsAsync(factory)).IsEqualTo(1);
    }

    [Test]
    public async Task ConcurrentDeletionsOfTwoAdministratorsLeaveOneAdministrator()
    {
        Skip.Unless(PostgresWebApplicationFactory.IsConfigured,
            $"Set {PostgresWebApplicationFactory.ConnectionVariable} to run the PostgreSQL tests.");
        await using var factory = new PostgresWebApplicationFactory();

        await DemoteSeededAdministratorsAsync(factory);
        var ada = await factory.CreateClientForNewUserAsync("ada@example.com", UserRole.Admin);
        var bo = await factory.CreateClientForNewUserAsync("bo@example.com", UserRole.Admin);
        var adaId = await GlobalIdAsync(ada, "ada@example.com");
        var boId = await GlobalIdAsync(ada, "bo@example.com");
        const string deleteUser = "mutation($id: ID!) { deleteUser(id: $id) }";

        var results = await Task.WhenAll(
            PostAsync(ada, deleteUser, new { id = boId }),
            PostAsync(bo, deleteUser, new { id = adaId }));

        var succeeded = results.Count(root => !root.TryGetProperty("errors", out _));
        await Assert.That(succeeded).IsEqualTo(1);
        await Assert.That(await CountAdministratorsAsync(factory)).IsEqualTo(1);
    }

    private static async Task DemoteSeededAdministratorsAsync(PostgresWebApplicationFactory factory)
    {
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        await db.Database.EnsureCreatedAsync();
        await factory.Services.GetRequiredService<AdminUsers>().All(db)
            .Where(u => u.Role == UserRole.Admin)
            .ExecuteUpdateAsync(s => s.SetProperty(u => u.Role, UserRole.User));
    }

    private static async Task<int> CountAdministratorsAsync(PostgresWebApplicationFactory factory)
    {
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        return await factory.Services.GetRequiredService<AdminUsers>().All(db)
            .CountAsync(u => u.Role == UserRole.Admin);
    }
}
