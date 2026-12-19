using Athlify.Api.Domain.Wahoo;
using Athlify.Model.Database;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace Athlify.Api.Tests.Wahoo;

/// <summary>A failed Wahoo request is logged once, with the failure and the user, and without tokens.</summary>
[Category("#Unit")]
[Category("Wahoo")]
public sealed class WahooLogTests
{
    private const string Redirect = "http://localhost:5096/settings";
    private const string Save = "mutation { saveWahooCredentials(clientId: \"luca-app\", clientSecret: \"top-secret\") { connected } }";
    private const string Start = "mutation($redirectUri: String!) { startWahooConnection(redirectUri: $redirectUri) }";
    private const string Complete = "mutation($code: String!, $state: String!) { completeWahooConnection(code: $code, state: $state) { connected } }";
    private const string Check = "mutation { checkWahooConnection { outcome } }";
    private const string Preview = "mutation { previewWahooSync { newRideCount } }";

    private static readonly string WahooNamespace = typeof(WahooConnections).Namespace!;

    private readonly GraphQl _graphQl = new();

    [Test]
    public async Task AFailedConnectionIsLogged()
    {
        await using var factory = new WahooWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        factory.Wahoo.ExchangeFailure = WahooFailure.Unauthorized;

        await ConnectAsync(client);

        await AssertOneFailureAsync(factory, "luca@example.com", WahooFailure.Unauthorized, "connecting");
    }

    [Test]
    public async Task AFailedCheckIsLogged()
    {
        await using var factory = new WahooWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        await ConnectAsync(client);
        factory.Wahoo.UserFailure = WahooFailure.RateLimited;

        await _graphQl.DataAsync(client, Check);

        await AssertOneFailureAsync(factory, "luca@example.com", WahooFailure.RateLimited, "checking the connection");
    }

    [Test]
    public async Task AFailedSynchronizationIsLoggedOnceWithTheCause()
    {
        await using var factory = new WahooWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        await ConnectAsync(client);
        factory.Wahoo.WorkoutsFailure = WahooFailure.Unavailable;

        await _graphQl.PostAsync(client, Preview);

        await AssertOneFailureAsync(factory, "luca@example.com", WahooFailure.Unavailable, "synchronizing");
    }

    private async Task ConnectAsync(HttpClient client)
    {
        await _graphQl.DataAsync(client, Save);
        var url = new Uri((await _graphQl.DataAsync(client, Start, new { redirectUri = Redirect }))
            .GetProperty("startWahooConnection").GetString()!);
        var state = Uri.UnescapeDataString(url.Query.Split("state=")[1]);
        await _graphQl.PostAsync(client, Complete, new { code = "code", state });
    }

    private static async Task AssertOneFailureAsync(
        WahooWebApplicationFactory factory,
        string username,
        WahooFailure failure,
        string action)
    {
        int userId;
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            userId = await scope.ServiceProvider.GetRequiredService<AthlifyDbContext>().Users
                .IgnoreQueryFilters([AthlifyDbContext.OwnerFilter])
                .Where(u => u.Username == username)
                .Select(u => u.Id)
                .SingleAsync();
        }

        var warnings = factory.Log.Entries
            .Where(e => e.Level >= LogLevel.Warning && e.Category.StartsWith(WahooNamespace, StringComparison.Ordinal))
            .ToList();
        await Assert.That(warnings).Count().IsEqualTo(1);
        await Assert.That(warnings[0].Message)
            .IsEqualTo($"Wahoo request failed while {action} for user {userId}: {failure}.");
        await Assert.That(factory.Log.Entries.Any(e => e.Message.Contains("access-", StringComparison.Ordinal)
            || e.Message.Contains("top-secret", StringComparison.Ordinal))).IsFalse();
    }
}
