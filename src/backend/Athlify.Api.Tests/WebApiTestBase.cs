using Athlify.Api.Domain.Auth;
using Athlify.Api.Domain.Users;
using Athlify.Model.Auth;
using Athlify.Model.Database;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using TUnit.AspNetCore;

namespace Athlify.Api.Tests;

// TUnit Docs: https://tunit.dev/docs/examples/aspnet

public abstract class WebApiTestBase : WebApplicationTest<MyWebApplicationFactory, Program>
{
    /// <summary>
    /// Creates a user in this test's database and returns a client that acts as that user.
    /// <c>Factory.CreateClient()</c> without this helper acts as nobody (<c>NOT_AUTHENTICATED</c>).
    /// </summary>
    protected Task<HttpClient> CreateUserClientAsync(string username = "luca@example.com", UserRole role = UserRole.User)
        => Factory.Services.CreateClientForNewUserAsync(Factory.CreateClient, username, role);

    /// <summary>A user by username, read around the owner filter.</summary>
    protected async Task<User> GetUserAsync(string username)
    {
        await using var scope = Factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        return await Factory.Services.GetRequiredService<AdminUsers>().All(db).AsNoTracking().SingleAsync(u => u.Username == username);
    }

    /// <summary>Gives the user a password and returns their id.</summary>
    protected async Task<int> SetPasswordAsync(string username, string password)
    {
        await using var scope = Factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        var user = await Factory.Services.GetRequiredService<AdminUsers>().All(db).SingleAsync(u => u.Username == username);
        user.PasswordHash = scope.ServiceProvider.GetRequiredService<IHashService>().HashPassword(password);
        await db.SaveChangesAsync();
        return user.Id;
    }

    protected async Task AddRefreshTokensAsync(int userId, int count)
    {
        await using var scope = Factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        for (var i = 0; i < count; i++)
        {
            db.RefreshTokens.Add(new RefreshToken
            {
                UserId = userId,
                TokenHash = Guid.NewGuid().ToString("N"),
                FamilyId = Guid.NewGuid(),
                Created = DateTime.UtcNow,
                CreatedByIp = "127.0.0.1",
                ExpiresAt = DateTime.UtcNow.AddDays(7),
            });
        }

        await db.SaveChangesAsync();
    }

    protected async Task<List<RefreshToken>> GetRefreshTokensAsync(int userId)
    {
        await using var scope = Factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        return await db.RefreshTokens.IgnoreQueryFilters().AsNoTracking().Where(t => t.UserId == userId).ToListAsync();
    }
}

// https://tunit.dev/docs/examples/aspnet#how-do-i-debug-lifecycle-issues
