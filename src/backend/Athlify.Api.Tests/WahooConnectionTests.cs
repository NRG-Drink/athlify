using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.Users;
using Athlify.Api.Domain.Wahoo;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using System.Text.Json;
using Athlify.Model.Auth;
using Athlify.Model.Database;
using Athlify.Model.Users;
using Athlify.Model.Wahoo;
using static Athlify.Api.Tests.GraphQl;

namespace Athlify.Api.Tests;

/// <summary>Connecting and disconnecting a Wahoo account.</summary>
public class WahooConnectionTests
{
    private const string Redirect = "http://localhost:5096/settings";

    private const string Start = "mutation($redirectUri: String!) { startWahooConnection(redirectUri: $redirectUri) }";

    private const string Save = """
        mutation($clientId: String!, $clientSecret: String!) {
            saveWahooCredentials(clientId: $clientId, clientSecret: $clientSecret) { clientId connected }
        }
        """;

    private const string Remove = "mutation { removeWahooCredentials { clientId } }";

    private const string Complete = """
        mutation($code: String!, $state: String!) {
            completeWahooConnection(code: $code, state: $state) { configured connected }
        }
        """;

    private const string Disconnect = "mutation { disconnectWahoo { deauthorized status { connected } } }";

    private const string Check = "mutation { checkWahooConnection { outcome status { connected } } }";

    private const string Status = "query { wahooStatus { configured clientId connected } }";

    [Test]
    public async Task ConnectingStoresEncryptedTokensAndShowsConnected()
    {
        await using var factory = new WahooWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");

        var result = await ConnectAsync(client);
        var status = (await DataAsync(client, Status)).GetProperty("wahooStatus");
        var stored = await ConnectionAsync(factory);

        await Assert.That(result.GetProperty("data").GetProperty("completeWahooConnection").GetProperty("connected").GetBoolean()).IsTrue();
        await Assert.That(status.GetProperty("configured").GetBoolean()).IsTrue();
        await Assert.That(status.GetProperty("connected").GetBoolean()).IsTrue();
        await Assert.That(stored!.WahooUserId).IsEqualTo(60462);
        await Assert.That(stored.AccessToken).DoesNotContain("access-code");
        await Assert.That(stored.RefreshToken).DoesNotContain("refresh-code");
    }

    [Test]
    public async Task EachUserConnectsWithTheirOwnCredentialsWhichStayEncrypted()
    {
        await using var factory = new WahooWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");

        var saved = await SaveAsync(client, "  luca-app ", "top-secret");
        await CompleteAsync(client, await StateAsync(client));
        var stored = await CredentialsAsync(factory);

        await Assert.That(saved.GetProperty("data").GetProperty("saveWahooCredentials").GetProperty("clientId").GetString())
            .IsEqualTo("luca-app");
        await Assert.That(factory.Wahoo.ExchangedWith).IsEqualTo(new WahooApp("luca-app", "top-secret"));
        await Assert.That(factory.Wahoo.ExchangedRedirectUri).IsEqualTo(Redirect);
        await Assert.That(stored!.ClientSecret).DoesNotContain("top-secret");
    }

    [Test]
    public async Task ConnectingNeedsCredentialsAndAWebRedirectAddress()
    {
        await using var factory = new WahooWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");

        var withoutCredentials = await PostAsync(client, Start, new { redirectUri = Redirect });
        var blank = await SaveAsync(client, " ", "");
        await SaveAsync(client);
        var script = await PostAsync(client, Start, new { redirectUri = "javascript:alert(1)" });

        await Assert.That(ErrorCodes(withoutCredentials)).Contains(DomainErrors.WahooCredentialsMissingCode);
        await Assert.That(ErrorFields(blank)).IsEquivalentTo(new[] { "clientId", "clientSecret" });
        await AssertValidationErrorAsync(script, "redirectUri");
    }

    [Test]
    public async Task CredentialsChangeOnlyWhileDisconnectedAndSurviveDisconnecting()
    {
        await using var factory = new WahooWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        await ConnectAsync(client);

        var saveWhileConnected = await SaveAsync(client, "other", "secret");
        var removeWhileConnected = await PostAsync(client, Remove);
        await DataAsync(client, Disconnect);
        var afterDisconnect = (await DataAsync(client, Status)).GetProperty("wahooStatus");
        await DataAsync(client, Remove);

        await Assert.That(ErrorCodes(saveWhileConnected)).Contains(DomainErrors.WahooAlreadyConnectedCode);
        await Assert.That(ErrorCodes(removeWhileConnected)).Contains(DomainErrors.WahooAlreadyConnectedCode);
        await Assert.That(afterDisconnect.GetProperty("clientId").GetString()).IsEqualTo("client");
        await Assert.That(await CredentialsAsync(factory)).IsNull();
    }

    [Test]
    public async Task ForeignExpiredAndTamperedStatesAreRejected()
    {
        await using var factory = new WahooWebApplicationFactory();
        var luca = await factory.CreateClientForNewUserAsync("luca@example.com");
        var mia = await factory.CreateClientForNewUserAsync("mia@example.com");
        await SaveAsync(luca);
        await SaveAsync(mia);
        var state = await StateAsync(luca);

        var foreign = await CompleteAsync(mia, state);
        var tampered = await CompleteAsync(luca, state[..^2] + (state.EndsWith("AA") ? "BB" : "AA"));
        factory.Clock.Now += TimeSpan.FromMinutes(11);
        var expired = await CompleteAsync(luca, state);

        foreach (var rejected in new[] { foreign, tampered, expired })
        {
            await Assert.That(ErrorCodes(rejected)).Contains(DomainErrors.WahooStateInvalidCode);
        }

        await Assert.That(await ConnectionAsync(factory)).IsNull();
    }

    [Test]
    [Arguments(null, false, DomainErrors.WahooScopeMissingCode)]
    [Arguments(WahooFailure.Forbidden, true, DomainErrors.WahooScopeMissingCode)]
    [Arguments(WahooFailure.Unauthorized, true, DomainErrors.WahooCredentialsRejectedCode)]
    [Arguments(WahooFailure.RateLimited, true, DomainErrors.WahooRateLimitedCode)]
    [Arguments(WahooFailure.Unavailable, true, DomainErrors.WahooUnavailableCode)]
    public async Task AFailedConnectStoresNothing(WahooFailure? failure, bool canRead, string code)
    {
        await using var factory = new WahooWebApplicationFactory();
        factory.Wahoo.ExchangeFailure = failure;
        factory.Wahoo.CanReadWorkouts = canRead;
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");

        var result = await ConnectAsync(client);

        await Assert.That(ErrorCodes(result)).Contains(code);
        await Assert.That(await ConnectionAsync(factory)).IsNull();
    }

    [Test]
    public async Task AWahooAccountOfAnotherUserIsRejectedWithoutDeauthorizing()
    {
        await using var factory = new WahooWebApplicationFactory();
        var luca = await factory.CreateClientForNewUserAsync("luca@example.com");
        var mia = await factory.CreateClientForNewUserAsync("mia@example.com");
        await ConnectAsync(luca);

        var result = await ConnectAsync(mia);
        var status = (await DataAsync(mia, Status)).GetProperty("wahooStatus");

        await Assert.That(ErrorCodes(result)).Contains(DomainErrors.WahooAccountAlreadyLinkedCode);
        await Assert.That(status.GetProperty("connected").GetBoolean()).IsFalse();
        await Assert.That(factory.Wahoo.Deauthorized).IsEmpty();
    }

    [Test]
    public async Task WithoutAnEncryptionKeyTheStatusSaysSoAndSetupFails()
    {
        await using var factory = new WahooWebApplicationFactory(configured: false);
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");

        var status = (await DataAsync(client, Status)).GetProperty("wahooStatus");
        var saved = await SaveAsync(client);
        var started = await PostAsync(client, Start, new { redirectUri = Redirect });

        await Assert.That(status.GetProperty("configured").GetBoolean()).IsFalse();
        await Assert.That(ErrorCodes(saved)).Contains(DomainErrors.WahooNotConfiguredCode);
        await Assert.That(ErrorCodes(started)).Contains(DomainErrors.WahooNotConfiguredCode);
    }

    [Test]
    public async Task DisconnectingDeauthorizesAndRemovesTheConnection()
    {
        await using var factory = new WahooWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        await ConnectAsync(client);

        var result = (await DataAsync(client, Disconnect)).GetProperty("disconnectWahoo");
        var again = await PostAsync(client, Disconnect);

        await Assert.That(result.GetProperty("deauthorized").GetBoolean()).IsTrue();
        await Assert.That(result.GetProperty("status").GetProperty("connected").GetBoolean()).IsFalse();
        await Assert.That(factory.Wahoo.Deauthorized).IsEquivalentTo(new[] { "access-code" });
        await Assert.That(await ConnectionAsync(factory)).IsNull();
        await Assert.That(ErrorCodes(again)).Contains(DomainErrors.WahooNotConnectedCode);
    }

    [Test]
    public async Task DisconnectingWhileWahooIsDownRemovesTheConnectionAndSaysSo()
    {
        await using var factory = new WahooWebApplicationFactory();
        factory.Wahoo.DeauthorizeFailure = WahooFailure.Unavailable;
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        await ConnectAsync(client);

        var result = (await DataAsync(client, Disconnect)).GetProperty("disconnectWahoo");

        await Assert.That(result.GetProperty("deauthorized").GetBoolean()).IsFalse();
        await Assert.That(await ConnectionAsync(factory)).IsNull();
    }

    [Test]
    public async Task DisconnectingARevokedGrantCountsAsDeauthorized()
    {
        await using var factory = new WahooWebApplicationFactory();
        factory.Wahoo.RefreshFailure = WahooFailure.Unauthorized;
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        await ConnectAsync(client);
        factory.Clock.Now += TimeSpan.FromHours(3);

        var result = (await DataAsync(client, Disconnect)).GetProperty("disconnectWahoo");

        await Assert.That(result.GetProperty("deauthorized").GetBoolean()).IsTrue();
        await Assert.That(await ConnectionAsync(factory)).IsNull();
    }

    [Test]
    public async Task DisconnectingUnreadableTokensRemovesTheConnectionAndSaysSo()
    {
        await using var factory = new WahooWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        await ConnectAsync(client);
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
            var connection = await db.WahooConnections.IgnoreQueryFilters().SingleAsync();
            connection.AccessToken = "encrypted-with-another-key";
            await db.SaveChangesAsync();
        }

        var result = (await DataAsync(client, Disconnect)).GetProperty("disconnectWahoo");

        await Assert.That(result.GetProperty("deauthorized").GetBoolean()).IsFalse();
        await Assert.That(await ConnectionAsync(factory)).IsNull();
    }

    [Test]
    public async Task CheckingAWorkingConnectionKeepsIt()
    {
        await using var factory = new WahooWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        await ConnectAsync(client);

        var result = await CheckAsync(client);

        await Assert.That(result.GetProperty("outcome").GetString()).IsEqualTo("OK");
        await Assert.That(result.GetProperty("status").GetProperty("connected").GetBoolean()).IsTrue();
        await Assert.That(await ConnectionAsync(factory)).IsNotNull();
    }

    [Test]
    public async Task CheckingWithoutAConnectionSaysDisconnected()
    {
        await using var factory = new WahooWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");

        var result = await CheckAsync(client);

        await Assert.That(result.GetProperty("outcome").GetString()).IsEqualTo("DISCONNECTED");
    }

    [Test]
    public async Task CheckingARevokedGrantRemovesTheConnection()
    {
        await using var factory = new WahooWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        await ConnectAsync(client);
        factory.Wahoo.UserFailure = WahooFailure.Unauthorized;

        var result = await CheckAsync(client);

        await Assert.That(result.GetProperty("outcome").GetString()).IsEqualTo("DISCONNECTED");
        await Assert.That(result.GetProperty("status").GetProperty("connected").GetBoolean()).IsFalse();
        await Assert.That(await ConnectionAsync(factory)).IsNull();
    }

    [Test]
    public async Task CheckingAnExpiredTokenWithARevokedRefreshRemovesTheConnection()
    {
        await using var factory = new WahooWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        await ConnectAsync(client);
        factory.Wahoo.RefreshFailure = WahooFailure.Unauthorized;
        factory.Clock.Now += TimeSpan.FromHours(3);

        var result = await CheckAsync(client);

        await Assert.That(result.GetProperty("outcome").GetString()).IsEqualTo("DISCONNECTED");
        await Assert.That(await ConnectionAsync(factory)).IsNull();
    }

    [Test]
    public async Task CheckingAGrantOfAnotherWahooAccountRemovesTheConnection()
    {
        await using var factory = new WahooWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        await ConnectAsync(client);
        factory.Wahoo.UserId += 1;

        var result = await CheckAsync(client);

        await Assert.That(result.GetProperty("outcome").GetString()).IsEqualTo("DISCONNECTED");
        await Assert.That(await ConnectionAsync(factory)).IsNull();
    }

    [Test]
    public async Task CheckingWithoutTheWorkoutsPermissionKeepsTheConnection()
    {
        await using var factory = new WahooWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        await ConnectAsync(client);
        factory.Wahoo.CanReadWorkouts = false;

        var result = await CheckAsync(client);

        await Assert.That(result.GetProperty("outcome").GetString()).IsEqualTo("MISSING_PERMISSION");
        await Assert.That(await ConnectionAsync(factory)).IsNotNull();
    }

    [Test]
    [Arguments(WahooFailure.RateLimited, "RATE_LIMITED")]
    [Arguments(WahooFailure.Unavailable, "UNAVAILABLE")]
    public async Task CheckingWhileWahooIsUnwellChangesNothing(WahooFailure failure, string outcome)
    {
        await using var factory = new WahooWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        await ConnectAsync(client);
        factory.Wahoo.UserFailure = failure;

        var result = await CheckAsync(client);

        await Assert.That(result.GetProperty("outcome").GetString()).IsEqualTo(outcome);
        await Assert.That(await ConnectionAsync(factory)).IsNotNull();
    }

    [Test]
    public async Task CheckingUnreadableTokensRemovesTheConnection()
    {
        await using var factory = new WahooWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        await ConnectAsync(client);
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
            var connection = await db.WahooConnections.IgnoreQueryFilters().SingleAsync();
            connection.AccessToken = "encrypted-with-another-key";
            await db.SaveChangesAsync();
        }

        var result = await CheckAsync(client);

        await Assert.That(result.GetProperty("outcome").GetString()).IsEqualTo("DISCONNECTED");
        await Assert.That(await ConnectionAsync(factory)).IsNull();
    }

    [Test]
    public async Task ConcurrentRequestsRefreshAnExpiredTokenOnce()
    {
        await using var factory = new WahooWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        await ConnectAsync(client);
        var userId = (await ConnectionAsync(factory))!.UserId;
        factory.Clock.Now += TimeSpan.FromHours(3);

        var tokens = await Task.WhenAll(AccessTokenAsync(factory, userId), AccessTokenAsync(factory, userId));

        await Assert.That(factory.Wahoo.Refreshes).IsEqualTo(1);
        await Assert.That(tokens).IsEquivalentTo(new[] { "access-1", "access-1" });
        await Assert.That(await AccessTokenAsync(factory, userId)).IsEqualTo("access-1");
    }

    [Test]
    public async Task AnotherUserSeesNoConnection()
    {
        await using var factory = new WahooWebApplicationFactory();
        var luca = await factory.CreateClientForNewUserAsync("luca@example.com");
        var mia = await factory.CreateClientForNewUserAsync("mia@example.com");
        await ConnectAsync(luca);

        var status = (await DataAsync(mia, Status)).GetProperty("wahooStatus");
        var disconnect = await PostAsync(mia, Disconnect);

        await Assert.That(status.GetProperty("connected").GetBoolean()).IsFalse();
        await Assert.That(IsNull(status.GetProperty("clientId"))).IsTrue();
        await Assert.That(ErrorCodes(disconnect)).Contains(DomainErrors.WahooNotConnectedCode);
        await Assert.That(await ConnectionAsync(factory)).IsNotNull();
    }

    [Test]
    [Arguments(null)]
    [Arguments(WahooFailure.Unavailable)]
    public async Task DeletingAUserRemovesTheConnectionEvenWhenWahooFails(WahooFailure? failure)
    {
        await using var factory = new WahooWebApplicationFactory();
        factory.Wahoo.DeauthorizeFailure = failure;
        var admin = await factory.CreateClientForNewUserAsync("admin@example.com", UserRole.Admin);
        var luca = await factory.CreateClientForNewUserAsync("luca@example.com");
        await ConnectAsync(luca);

        await DataAsync(admin, "mutation($id: ID!) { deleteUser(id: $id) }",
            new { id = await GlobalIdAsync(admin, "luca@example.com") });

        await Assert.That(await ConnectionAsync(factory)).IsNull();
        await Assert.That(await CredentialsAsync(factory)).IsNull();
        await Assert.That(factory.Wahoo.Deauthorized.Count).IsEqualTo(failure is null ? 1 : 0);
    }

    [Test]
    public async Task TheSchemaExposesNoConnectionOrToken()
    {
        await using var factory = new WahooWebApplicationFactory();

        var sdl = await factory.CreateClient().GetStringAsync("/graphql?sdl");

        await Assert.That(sdl).Contains("type WahooStatus");
        await Assert.That(sdl).DoesNotContain("type WahooConnection ");
        await Assert.That(sdl).DoesNotContain("type WahooCredentials ");
        await Assert.That(sdl).DoesNotContain("wahooUserId");
    }

    private static Task<JsonElement> SaveAsync(HttpClient client, string clientId = "client", string clientSecret = "secret") =>
        PostAsync(client, Save, new { clientId, clientSecret });

    private static async Task<string> StateAsync(HttpClient client)
    {
        var data = await DataAsync(client, Start, new { redirectUri = Redirect });
        var url = new Uri(data.GetProperty("startWahooConnection").GetString()!);
        return Uri.UnescapeDataString(url.Query.Split("state=")[1]);
    }

    private static Task<JsonElement> CompleteAsync(HttpClient client, string state) =>
        PostAsync(client, Complete, new { code = "code", state });

    private static async Task<JsonElement> CheckAsync(HttpClient client) =>
        (await DataAsync(client, Check)).GetProperty("checkWahooConnection");

    private static async Task<JsonElement> ConnectAsync(HttpClient client)
    {
        await SaveAsync(client);
        return await CompleteAsync(client, await StateAsync(client));
    }

    private static async Task<WahooConnection?> ConnectionAsync(WahooWebApplicationFactory factory)
    {
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        return await db.WahooConnections.IgnoreQueryFilters().AsNoTracking().SingleOrDefaultAsync();
    }

    private static async Task<WahooCredentials?> CredentialsAsync(WahooWebApplicationFactory factory)
    {
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        return await db.WahooCredentials.IgnoreQueryFilters().AsNoTracking().SingleOrDefaultAsync();
    }

    private static async Task<string> AccessTokenAsync(WahooWebApplicationFactory factory, int userId)
    {
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        return await scope.ServiceProvider.GetRequiredService<WahooConnections>()
            .GetAccessTokenAsync(db, userId, CancellationToken.None);
    }
}
