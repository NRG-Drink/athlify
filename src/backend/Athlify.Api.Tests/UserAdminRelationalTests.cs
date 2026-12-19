using Athlify.Api.Domain.Activities;
using Athlify.Api.Domain.Auth;
using Athlify.Api.Domain.Body;
using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.Events;
using Athlify.Api.Domain.Gadgets;
using Athlify.Api.Domain.Tags;
using Athlify.Api.Domain.Users;
using Athlify.Model.Activities;
using Athlify.Model.Auth;
using Athlify.Model.Bikes;
using Athlify.Model.Body;
using Athlify.Model.Common;
using Athlify.Model.Database;
using Athlify.Model.Events;
using Athlify.Model.Gadgets;
using Athlify.Model.Tags;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using static Athlify.Api.Tests.GraphQl;

namespace Athlify.Api.Tests;

/// <summary>Admin user management on SQLite, where transactions must use the execution strategy and foreign keys are enforced.</summary>
public class UserAdminRelationalTests
{
    private const string UpdateUser = """
        mutation($id: ID!, $input: UpdateUserInput!) {
          updateUser(id: $id, input: $input) { id role }
        }
        """;

    [Test]
    public async Task CreateUserSavesTheInitialPresetsWithTheRetryingExecutionStrategy()
    {
        await using var factory = new SqliteWebApplicationFactory();
        var admin = await factory.CreateClientForNewUserAsync("ada@example.com", UserRole.Admin);

        await DataAsync(admin, """
            mutation($input: CreateUserInput!) { createUser(input: $input) { id } }
            """, new
        {
            input = new
            {
                username = "mia@example.com",
                firstName = "Mia",
                lastName = "Meier",
                language = "EN",
                role = "USER",
                password = "secret-pass",
            },
        });

        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        var mia = await scope.ServiceProvider.GetRequiredService<AdminUsers>().All(db)
            .SingleAsync(u => u.Username == "mia@example.com");
        var names = await db.SavedViews.IgnoreQueryFilters([AthlifyDbContext.OwnerFilter])
            .Where(v => v.UserId == mia.Id).Select(v => v.Name).ToListAsync();
        await Assert.That(names).IsEquivalentTo(["42 days", "YTD", "First half", "Second half", "Full year", "All data"]);
    }

    [Test]
    public async Task UpdateUserSavesNameLanguageAndRoleWithTheRetryingExecutionStrategy()
    {
        await using var factory = new SqliteWebApplicationFactory();
        var admin = await factory.CreateClientForNewUserAsync("ada@example.com", UserRole.Admin);
        await SeedLinkedDataAsync(factory, "luca@example.com");
        var id = await GlobalIdAsync(admin, "luca@example.com");

        var root = await PostAsync(admin, UpdateUser, new { id, input = new { firstName = "Lucas", language = "EN" } });
        var promoted = await PostAsync(admin, UpdateUser, new { id, input = new { role = "ADMIN" } });

        await Assert.That(root.TryGetProperty("errors", out _)).IsFalse();
        await Assert.That(promoted.TryGetProperty("errors", out _)).IsFalse();
        await Assert.That(promoted.GetProperty("data").GetProperty("updateUser").GetProperty("role").GetString())
            .IsEqualTo("ADMIN");
    }

    [Test]
    public async Task DeleteUserRemovesLinkedDataAndKeepsTheDataOfOtherUsers()
    {
        await using var factory = new SqliteWebApplicationFactory();
        var admin = await factory.CreateClientForNewUserAsync("ada@example.com", UserRole.Admin);
        var baselineJoinRows = await CountJoinRowsAsync(factory);
        var victimId = await SeedLinkedDataAsync(factory, "luca@example.com");
        var survivorId = await SeedLinkedDataAsync(factory, "mia@example.com");
        var joinRowsBefore = await CountJoinRowsAsync(factory);

        var root = await PostAsync(admin, "mutation($id: ID!) { deleteUser(id: $id) }",
            new { id = await GlobalIdAsync(admin, "luca@example.com") });

        await Assert.That(root.TryGetProperty("errors", out _)).IsFalse();
        await Assert.That(await CountOwnedRowsAsync(factory, victimId)).IsEqualTo(0);
        await Assert.That(await CountOwnedRowsAsync(factory, survivorId)).IsGreaterThan(0);
        var addedByUsers = joinRowsBefore - baselineJoinRows;
        await Assert.That(addedByUsers).IsGreaterThan(0);
        await Assert.That(await CountJoinRowsAsync(factory)).IsEqualTo(baselineJoinRows + (addedByUsers / 2));
    }

    private static async Task<int> SeedLinkedDataAsync(MyWebApplicationFactory factory, string username)
    {
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        var user = new User { Username = username, FirstName = "Test", LastName = username };
        db.Users.Add(user);
        await db.SaveChangesAsync();

        var tag = new Tag { UserId = user.Id, Name = "Tour", NormalizedName = "TOUR" };
        var bike = new Bike { UserId = user.Id, Brand = "Canyon", Model = "Endurace", Tags = { tag } };
        var gadget = new Gadget { UserId = user.Id, Brand = "Garmin", Model = "Edge", Bikes = { bike }, Tags = { tag } };
        var road = new ActivityType { UserId = user.Id, Name = "Road", NormalizedName = "ROAD" };
        var crash = new EventType { UserId = user.Id, Name = "Crash", NormalizedName = "CRASH" };
        var merged = new Activity
        {
            UserId = user.Id,
            Date = DateTime.UtcNow,
            Type = road,
            Time = 3600,
            Distance = 30,
            Source = Source.Merged,
            Bike = bike,
        };
        db.AddRange(
            tag, bike, gadget, merged,
            new Activity
            {
                UserId = user.Id,
                Date = DateTime.UtcNow,
                Type = road,
                Time = 3600,
                Distance = 30,
                Bike = bike,
                MergedInto = merged,
                Tags = { tag },
                Gadgets = { gadget },
            },
            new Event
            {
                UserId = user.Id,
                Name = "Crash",
                Type = crash,
                StartDate = DateOnly.FromDateTime(DateTime.UtcNow),
                Tags = { tag },
            },
            new MaintenanceCycle { UserId = user.Id, Bike = bike },
            new BodyStats { UserId = user.Id, Date = DateTime.UtcNow, Weight = 70 },
            new RefreshToken
            {
                UserId = user.Id,
                TokenHash = Guid.NewGuid().ToString("N"),
                FamilyId = Guid.NewGuid(),
                Created = DateTime.UtcNow,
                CreatedByIp = "127.0.0.1",
                ExpiresAt = DateTime.UtcNow.AddDays(7),
            });
        await db.SaveChangesAsync();
        return user.Id;
    }

    private static async Task<int> CountOwnedRowsAsync(MyWebApplicationFactory factory, int userId)
    {
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        return await db.Users.IgnoreQueryFilters().CountAsync(u => u.Id == userId)
            + await db.Activities.IgnoreQueryFilters().CountAsync(e => e.UserId == userId)
            + await db.Bikes.IgnoreQueryFilters().CountAsync(e => e.UserId == userId)
            + await db.ActivityTypes.IgnoreQueryFilters().CountAsync(e => e.UserId == userId)
            + await db.EventTypes.IgnoreQueryFilters().CountAsync(e => e.UserId == userId)
            + await db.Gadgets.IgnoreQueryFilters().CountAsync(e => e.UserId == userId)
            + await db.MaintenanceCycles.IgnoreQueryFilters().CountAsync(e => e.UserId == userId)
            + await db.Tags.IgnoreQueryFilters().CountAsync(e => e.UserId == userId)
            + await db.Events.IgnoreQueryFilters().CountAsync(e => e.UserId == userId)
            + await db.BodyStats.IgnoreQueryFilters().CountAsync(e => e.UserId == userId)
            + await db.RefreshTokens.IgnoreQueryFilters().CountAsync(e => e.UserId == userId);
    }

    private static async Task<long> CountJoinRowsAsync(MyWebApplicationFactory factory)
    {
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        return await db.Database.SqlQuery<long>($"""
            SELECT (SELECT COUNT(*) FROM "ActivityTags") + (SELECT COUNT(*) FROM "ActivityGadgets")
                 + (SELECT COUNT(*) FROM "BikeTags") + (SELECT COUNT(*) FROM "BikeGadgets")
                 + (SELECT COUNT(*) FROM "GadgetTags") + (SELECT COUNT(*) FROM "EventTags") AS "Value"
            """).SingleAsync();
    }
}
