using Athlify.Api.Database;
using Athlify.Api.Domain.Wahoo;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Athlify.Api.Tests;

/// <summary>The migrated Wahoo connection table on PostgreSQL.</summary>
public class WahooPostgresTests
{
    [Test]
    public async Task AWahooAccountBelongsToOneUserOnPostgreSql()
    {
        Skip.Unless(PostgresWebApplicationFactory.IsConfigured,
            $"Set {PostgresWebApplicationFactory.ConnectionVariable} to run the PostgreSQL tests.");
        await using var factory = new PostgresWebApplicationFactory();
        await factory.CreateClientForNewUserAsync("luca@example.com");
        await factory.CreateClientForNewUserAsync("mia@example.com");
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        var userIds = await db.Users.IgnoreQueryFilters().Select(u => u.Id).OrderBy(id => id).ToListAsync();
        db.WahooConnections.Add(new WahooConnection { UserId = userIds[^2], WahooUserId = 7 });
        await db.SaveChangesAsync();
        db.WahooConnections.Add(new WahooConnection { UserId = userIds[^1], WahooUserId = 7 });

        await Assert.ThrowsAsync<DbUpdateException>(() => db.SaveChangesAsync());
    }

    [Test]
    public async Task ARideIsSkippedOncePerUserOnPostgreSql()
    {
        Skip.Unless(PostgresWebApplicationFactory.IsConfigured,
            $"Set {PostgresWebApplicationFactory.ConnectionVariable} to run the PostgreSQL tests.");
        await using var factory = new PostgresWebApplicationFactory();
        await factory.CreateClientForNewUserAsync("luca@example.com");
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        var userId = await db.Users.IgnoreQueryFilters().Select(u => u.Id).OrderBy(id => id).LastAsync();
        db.WahooSkippedWorkouts.Add(new WahooSkippedWorkout { UserId = userId, WorkoutId = 5 });
        await db.SaveChangesAsync();
        db.WahooSkippedWorkouts.Add(new WahooSkippedWorkout { UserId = userId, WorkoutId = 5 });

        await Assert.ThrowsAsync<DbUpdateException>(() => db.SaveChangesAsync());
    }
}
