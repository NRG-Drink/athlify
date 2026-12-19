using Athlify.Model.Database;
using Athlify.Model.Wahoo;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Athlify.Api.Tests.Wahoo;

/// <summary>The unique indexes of the Wahoo tables, which InMemory does not enforce.</summary>
[Category("#Unit")]
[Category("Wahoo")]
public class WahooUniqueIndexTests
{
    [Test]
    public async Task AWahooAccountBelongsToOneUser()
    {
        await using var factory = new SqliteWebApplicationFactory();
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
    public async Task ARideIsSkippedOncePerUser()
    {
        await using var factory = new SqliteWebApplicationFactory();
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
