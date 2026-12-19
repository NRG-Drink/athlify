using Athlify.Api.Domain.Auth;
using Athlify.Api.Domain.Users;
using Athlify.Model.Database;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace Athlify.Api.Tests.Users;

/// <summary>Password changes and admin actions are logged with the acting and the target user.</summary>
[Category("#Unit")]
[Category("Auth")]
public sealed class UserLogTests
{
    private const string Admin = "admin@example.com";
    private const string Luca = "luca@example.com";
    private const string Password = "a-secret-password";

    private static readonly string AdminCategory = typeof(UserAdminMutation).FullName!;

    private readonly GraphQl _graphQl = new();

    [Test]
    public async Task APasswordChangeIsLogged()
    {
        await using var factory = new MyWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync(Luca);
        var lucaId = await SetPasswordAsync(factory, Luca, "old-secret");

        await _graphQl.DataAsync(client, "mutation($input: UpdateMeInput!) { updateMe(input: $input) { username } }", new
        {
            input = new { passwordChange = new { currentPassword = "old-secret", newPassword = Password } },
        });

        await AssertLoggedAsync(factory, typeof(UserMutation).FullName!,
            $"User {lucaId} changed their password; their sessions are revoked.");
    }

    [Test]
    public async Task CreatingAUserIsLogged()
    {
        await using var factory = new MyWebApplicationFactory();
        var admin = await factory.CreateClientForNewUserAsync(Admin, UserRole.Admin);

        await _graphQl.DataAsync(admin, "mutation($input: CreateUserInput!) { createUser(input: $input) { id } }", new
        {
            input = new { username = "mia", firstName = "Mia", lastName = "Meier", role = "USER", password = Password },
        });

        await AssertLoggedAsync(factory, AdminCategory,
            $"Administrator {await IdAsync(factory, Admin)} created user {await IdAsync(factory, "mia")} with role User.");
    }

    [Test]
    public async Task ChangingARoleIsLogged()
    {
        await using var factory = new MyWebApplicationFactory();
        var admin = await factory.CreateClientForNewUserAsync(Admin, UserRole.Admin);
        await factory.CreateClientForNewUserAsync(Luca);

        await _graphQl.DataAsync(admin, "mutation($id: ID!, $input: UpdateUserInput!) { updateUser(id: $id, input: $input) { role } }", new
        {
            id = await _graphQl.GlobalIdAsync(admin, Luca),
            input = new { role = "ADMIN" },
        });

        await AssertLoggedAsync(factory, AdminCategory,
            $"Administrator {await IdAsync(factory, Admin)} changed the role of user {await IdAsync(factory, Luca)} from User to Admin; their sessions are revoked.");
    }

    [Test]
    public async Task ResettingAPasswordIsLogged()
    {
        await using var factory = new MyWebApplicationFactory();
        var admin = await factory.CreateClientForNewUserAsync(Admin, UserRole.Admin);
        await factory.CreateClientForNewUserAsync(Luca);

        await _graphQl.DataAsync(admin, "mutation($id: ID!, $input: ResetUserPasswordInput!) { resetUserPassword(id: $id, input: $input) { id } }", new
        {
            id = await _graphQl.GlobalIdAsync(admin, Luca),
            input = new { newPassword = Password },
        });

        await AssertLoggedAsync(factory, AdminCategory,
            $"Administrator {await IdAsync(factory, Admin)} reset the password of user {await IdAsync(factory, Luca)}; their sessions are revoked.");
    }

    [Test]
    public async Task DeletingAUserIsLogged()
    {
        await using var factory = new MyWebApplicationFactory();
        var admin = await factory.CreateClientForNewUserAsync(Admin, UserRole.Admin);
        await factory.CreateClientForNewUserAsync(Luca);
        var lucaId = await IdAsync(factory, Luca);

        await _graphQl.DataAsync(admin, "mutation($id: ID!) { deleteUser(id: $id) }", new
        {
            id = await _graphQl.GlobalIdAsync(admin, Luca),
        });

        await AssertLoggedAsync(factory, AdminCategory,
            $"Administrator {await IdAsync(factory, Admin)} deleted user {lucaId}.");
    }

    private static async Task AssertLoggedAsync(MyWebApplicationFactory factory, string category, string message)
    {
        var entries = factory.Log.Entries.Where(e => e.Category == category).ToList();
        await Assert.That(entries).Count().IsEqualTo(1);
        await Assert.That(entries[0].Level).IsEqualTo(LogLevel.Information);
        await Assert.That(entries[0].Message).IsEqualTo(message);
        await Assert.That(factory.Log.Entries.Any(e => e.Message.Contains(Password, StringComparison.Ordinal))).IsFalse();
    }

    private static async Task<int> IdAsync(MyWebApplicationFactory factory, string username)
    {
        await using var scope = factory.Services.CreateAsyncScope();
        return await Users(scope).Where(u => u.Username == username).Select(u => u.Id).SingleAsync();
    }

    private static async Task<int> SetPasswordAsync(MyWebApplicationFactory factory, string username, string password)
    {
        await using var scope = factory.Services.CreateAsyncScope();
        var user = await Users(scope).SingleAsync(u => u.Username == username);
        user.PasswordHash = scope.ServiceProvider.GetRequiredService<IHashService>().HashPassword(password);
        await scope.ServiceProvider.GetRequiredService<AthlifyDbContext>().SaveChangesAsync();
        return user.Id;
    }

    private static IQueryable<User> Users(AsyncServiceScope scope)
        => scope.ServiceProvider.GetRequiredService<AthlifyDbContext>().Users.IgnoreQueryFilters([AthlifyDbContext.OwnerFilter]);
}
