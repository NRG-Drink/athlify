using Athlify.Model.Database;
using Athlify.Model.Users;
using Microsoft.Extensions.DependencyInjection;

namespace Athlify.Api.Tests;

// TUnit Docs: https://tunit.dev/docs/examples/aspnet

/// <summary>Signs a test client in as a newly created user, for every test factory (InMemory, SQLite, PostgreSQL, per-test).</summary>
public static class TestUserClients
{
    public static async Task<HttpClient> CreateClientForNewUserAsync(
        this IServiceProvider services,
        Func<HttpClient> createClient,
        string username,
        UserRole role = UserRole.User)
    {
        int userId;
        await using (var scope = services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
            var user = new User { Username = username, FirstName = "Test", LastName = username, Role = role };
            db.Users.Add(user);
            await db.SaveChangesAsync();
            userId = user.Id;
        }

        var client = createClient();
        client.DefaultRequestHeaders.Add(TestCurrentUser.Header, userId.ToString());
        client.DefaultRequestHeaders.Add(TestAuthHandler.RoleHeader, role.ToString());
        return client;
    }
}
