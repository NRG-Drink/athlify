using Athlify.Api.Domain.Auth;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using System.Net;

namespace Athlify.Api.Tests.Auth.Misc;

/// <summary>Sign-in, sign-out and the first-run setup are logged without passwords or unknown usernames.</summary>
[Category("#Unit")]
[Category("Auth")]
public sealed class SessionLogTests
{
    private const string TestUserPassword = "test";
    private const string WrongPassword = "a-wrong-password";
    private const string UnknownUsername = "nobody-by-this-name";
    private const string SetupPassword = "a-long-enough-password";

    private static readonly string SessionCategory = typeof(SessionEndpoints).FullName!;

    [Test]
    public async Task ASuccessfulSignInAndSignOutAreLogged()
    {
        using var factory = new MiscTestFactory();
        using var client = factory.CreateClient();

        using var login = await LoginAsync(client, "test", TestUserPassword);
        var cookie = login.Headers.GetValues("Set-Cookie").First().Split(';')[0];
        using var logout = new HttpRequestMessage(HttpMethod.Post, "/auth/logout");
        logout.Headers.Add("Cookie", cookie);
        using var _ = await client.SendAsync(logout);

        var messages = SessionMessages(factory);
        await Assert.That(login.StatusCode).IsEqualTo(HttpStatusCode.OK);
        await Assert.That(messages).Count().IsEqualTo(2);
        await Assert.That(messages[0]).IsEqualTo("User 1 signed in.");
        await Assert.That(messages[1]).StartsWith("User 1 signed out; token family ");
        await Assert.That(factory.Log.Entries.Any(e => e.Message.Contains(cookie.Split('=')[1], StringComparison.Ordinal))).IsFalse();
    }

    [Test]
    public async Task AFailedSignInIsAWarningWithTheUser()
    {
        using var factory = new MiscTestFactory();
        using var client = factory.CreateClient();

        using var _ = await LoginAsync(client, "test", WrongPassword);

        var entry = factory.Log.Entries.Single(e => e.Category == SessionCategory);
        await Assert.That(entry.Level).IsEqualTo(LogLevel.Warning);
        await Assert.That(entry.Message).StartsWith("Failed sign-in for user 1 from ");
        await Assert.That(factory.Log.Entries.Any(e => e.Message.Contains(WrongPassword, StringComparison.Ordinal))).IsFalse();
    }

    [Test]
    public async Task AFailedSignInForAnUnknownUsernameDoesNotLogTheName()
    {
        using var factory = new MiscTestFactory();
        using var client = factory.CreateClient();

        using var _ = await LoginAsync(client, UnknownUsername, WrongPassword);

        var entry = factory.Log.Entries.Single(e => e.Category == SessionCategory);
        await Assert.That(entry.Level).IsEqualTo(LogLevel.Warning);
        await Assert.That(entry.Message).StartsWith("Failed sign-in for an unknown username from ");
        await Assert.That(factory.Log.Entries.Any(e => e.Message.Contains(UnknownUsername, StringComparison.Ordinal))).IsFalse();
    }

    [Test]
    public async Task TheFirstAdministratorIsLogged()
    {
        using var factory = new FreshInstanceFactory();
        using var client = factory.CreateClient();
        var token = factory.Services.GetRequiredService<SetupState>().Token;

        using var response = await client.PostAsJsonAsync("/auth/setup", new
        {
            token,
            username = "ada",
            firstName = "Ada",
            lastName = "Lovelace",
            password = SetupPassword,
        });

        var entry = factory.Log.Entries.Single(e => e.Category == typeof(FirstAdminCreator).FullName);
        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.Created);
        await Assert.That(entry.Level).IsEqualTo(LogLevel.Information);
        await Assert.That(entry.Message).IsEqualTo("First-run setup created the first Administrator 1.");
        await Assert.That(factory.Log.Entries.Any(e => e.Message.Contains(SetupPassword, StringComparison.Ordinal))).IsFalse();
    }

    private static Task<HttpResponseMessage> LoginAsync(HttpClient client, string username, string password)
        => client.PostAsJsonAsync("/auth/login", new { username, password });

    private static List<string> SessionMessages(AuthApiFactory factory)
        => factory.Log.Entries.Where(e => e.Category == SessionCategory).Select(e => e.Message).ToList();
}
