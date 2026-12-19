using Athlify.Api.Domain.Auth;
using Athlify.Api.Domain.Users;
using Athlify.Model.Database;
using Athlify.Model.Users;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using System.Net;
using System.Text.Json;

namespace Athlify.Api.Tests.AuthEndpoints.HashUpgrade;

public class HashUpgradeTestFactory : AuthApiFactory
{
    public override string ContentRootPath => Path.Combine(RootPath, "HashUpgrade");

    protected override Action<AthlifyDbContext> SeedDbFunc { get; set; } = db =>
    {
        foreach (var username in new[] { "legacy", "wrong", "current", "stale", "broken", "sessions", "settings" })
        {
            AddTestUser(db, username, "secret");
        }
    };
}

[Category("Auth")]
[ClassDataSource<AuthApiTestFixture<HashUpgradeTestFactory>>(Shared = SharedType.PerClass)]
public sealed class AuthEndpointTestsHashUpgrade(AuthApiTestFixture<HashUpgradeTestFactory> fixture)
    : AuthEndpointsTestsBase<HashUpgradeTestFactory>(fixture)
{
    private const string LegacyHash = HashServiceTests.LegacyHashOfSecret;

    [Test]
    public async Task TheApplicationHashesWithTheFixedWorkFactor()
    {
        var options = fixture.Factory.Services.GetRequiredService<IOptions<PasswordHasherOptions>>().Value;

        await Assert.That(options.IterationCount).IsEqualTo(220_000);
    }

    [Test]
    public async Task EveryRequestSharesOneHashServiceAndItsStandInHash()
    {
        await using var first = fixture.Factory.Services.CreateAsyncScope();
        await using var second = fixture.Factory.Services.CreateAsyncScope();

        await Assert.That(first.ServiceProvider.GetRequiredService<IHashService>())
            .IsSameReferenceAs(second.ServiceProvider.GetRequiredService<IHashService>());
    }

    [Test]
    public async Task Login_WithALegacyHash_UpgradesItAndKeepsThePassword()
    {
        await StoreHashAsync("legacy", LegacyHash);
        var before = await GetUserAsync("legacy");

        using var first = await LoginAsync("legacy", "secret");
        var after = await GetUserAsync("legacy");
        using var second = await LoginAsync("legacy", "secret");

        await Assert.That(first.StatusCode).IsEqualTo(HttpStatusCode.OK);
        await Assert.That(second.StatusCode).IsEqualTo(HttpStatusCode.OK);
        await Assert.That(HashService.VerifyPassword("secret", after.PasswordHash))
            .IsEqualTo(PasswordVerificationResult.Success);
        await Assert.That(after.ModifiedAt).IsGreaterThan(before.ModifiedAt);
    }

    [Test]
    public async Task Login_WithAWrongPassword_KeepsTheLegacyHash()
    {
        await StoreHashAsync("wrong", LegacyHash);

        using var response = await LoginAsync("wrong", "Secret");

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.Unauthorized);
        await Assert.That((await GetUserAsync("wrong")).PasswordHash).IsEqualTo(LegacyHash);
    }

    [Test]
    public async Task Login_WithACurrentHash_DoesNotRewriteIt()
    {
        var before = (await GetUserAsync("current")).PasswordHash;

        using var response = await LoginAsync("current", "secret");

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.OK);
        await Assert.That((await GetUserAsync("current")).PasswordHash).IsEqualTo(before);
    }

    [Test]
    public async Task Upgrade_AfterThePasswordChangedMeanwhile_KeepsTheNewerHash()
    {
        await StoreHashAsync("stale", LegacyHash);
        var verifiedUser = await GetUserAsync("stale");
        var newerHash = HashService.HashPassword("reset-by-admin");
        await StoreHashAsync("stale", newerHash);

        await using (var db = fixture.Factory.DbFactory())
        {
            await new PasswordUpgrade(HashService, NullLogger<PasswordUpgrade>.Instance).TryUpgradeAsync(db, verifiedUser, "secret");
        }

        await Assert.That((await GetUserAsync("stale")).PasswordHash).IsEqualTo(newerHash);
    }

    [Test]
    public async Task Login_WhenTheUpgradeCannotBeStored_StillSignsIn()
    {
        await StoreHashAsync("broken", LegacyHash);
        await using (var db = fixture.Factory.DbFactory())
        {
            await db.Database.ExecuteSqlRawAsync(
                """
                CREATE TRIGGER refuse_upgrade BEFORE UPDATE OF "PasswordHash" ON "Users" WHEN old."Username" = 'broken'
                BEGIN SELECT RAISE(ABORT, 'refused'); END
                """);
        }

        using var response = await LoginAsync("broken", "secret");

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.OK);
        await Assert.That(response.Headers.Contains("Set-Cookie")).IsTrue();
        await Assert.That((await GetUserAsync("broken")).PasswordHash).IsEqualTo(LegacyHash);
    }

    [Test]
    public async Task Login_ThatUpgrades_KeepsEarlierSessions()
    {
        using var earlier = await LoginAsync("sessions", "secret");
        var (_, earlierCookie, _) = await TestAndAddRtandAtAsync(earlier, isLogin: true);
        await StoreHashAsync("sessions", LegacyHash);

        using var upgrading = await LoginAsync("sessions", "secret");
        using var refresh = await RefreshTokenAsync(earlierCookie);

        await Assert.That((await GetUserAsync("sessions")).PasswordHash).IsNotEqualTo(LegacyHash);
        await Assert.That(refresh.StatusCode).IsEqualTo(HttpStatusCode.OK);
    }

    [Test]
    public async Task UpdateMe_WithALegacyCurrentPassword_StoresTheNewOneInTheCurrentFormat()
    {
        using var login = await LoginAsync("settings", "secret");
        var (_, _, accessToken) = await TestAndAddRtandAtAsync(login, isLogin: true);
        await StoreHashAsync("settings", LegacyHash);

        using var response = await PostGraphQl(
            fixture.Client,
            "mutation { updateMe(input: { passwordChange: { currentPassword: \"secret\", newPassword: \"new-secret\" } }) { username } }",
            accessToken);
        using var body = JsonDocument.Parse(await response.Content.ReadAsStringAsync());

        await Assert.That(body.RootElement.TryGetProperty("errors", out _)).IsFalse();
        await Assert.That(HashService.VerifyPassword("new-secret", (await GetUserAsync("settings")).PasswordHash))
            .IsEqualTo(PasswordVerificationResult.Success);
    }

    private IQueryable<User> Users(AthlifyDbContext db)
        => fixture.Factory.Services.GetRequiredService<AdminUsers>().All(db);

    private async Task<User> GetUserAsync(string username)
    {
        await using var db = fixture.Factory.DbFactory();
        return await Users(db).AsNoTracking().SingleAsync(u => u.Username == username);
    }

    private async Task StoreHashAsync(string username, string hash)
    {
        await using var db = fixture.Factory.DbFactory();
        await Users(db)
            .Where(u => u.Username == username)
            .ExecuteUpdateAsync(setters => setters.SetProperty(u => u.PasswordHash, hash));
    }
}
