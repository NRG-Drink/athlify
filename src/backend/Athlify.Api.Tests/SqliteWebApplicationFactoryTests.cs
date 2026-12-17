using Athlify.Api.Domain.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Athlify.Model.Database;
using Athlify.Model.Users;
using static Athlify.Api.Tests.GraphQl;

namespace Athlify.Api.Tests;

public class SqliteWebApplicationFactoryTests
{
    [Test]
    public async Task TheHostAnswersAGraphQlQueryOnACreatedSchema()
    {
        await using var factory = new SqliteWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");

        var root = await PostAsync(client, "query { bikes { nodes { id } } }");

        await Assert.That(root.TryGetProperty("errors", out _)).IsFalse();
    }

    [Test]
    public async Task ForeignKeysAreEnforced()
    {
        await using var factory = new SqliteWebApplicationFactory();
        await factory.CreateClientForNewUserAsync("luca@example.com");
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();

        var enabled = await db.Database.SqlQuery<long>($"SELECT foreign_keys AS \"Value\" FROM pragma_foreign_keys").SingleAsync();

        await Assert.That(enabled).IsEqualTo(1);
    }

    [Test]
    public async Task ASaveInATransactionOutsideTheExecutionStrategyIsRefused()
    {
        await using var factory = new SqliteWebApplicationFactory();
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();

        await using var transaction = await db.Database.BeginTransactionAsync();
        db.Users.Add(new User { Username = "luca@example.com", FirstName = "Luca", LastName = "Meier" });

        var exception = await Assert.ThrowsAsync<InvalidOperationException>(() => db.SaveChangesAsync());

        await Assert.That(exception!.Message).Contains("does not support user-initiated transactions");
    }

    [Test]
    public async Task ATransactionInsideTheExecutionStrategyRuns()
    {
        await using var factory = new SqliteWebApplicationFactory();
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();

        await db.Database.CreateExecutionStrategy().ExecuteAsync(async () =>
        {
            await using var transaction = await db.Database.BeginTransactionAsync();
        });
    }
}
