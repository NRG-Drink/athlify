using Athlify.Api.Domain.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using System.Net;

namespace Athlify.Api.Tests.Auth.PasswordChange;

[NotInParallel(nameof(AuthEndpointTestsPasswordChangeRace))]
[ClassDataSource<AuthApiTestFixture<PasswordChangeRaceTestFactory>>(Shared = SharedType.PerClass)]
[Category("#Unit")]
[Category("Auth")]
public sealed class AuthEndpointTestsPasswordChangeRace(AuthApiTestFixture<PasswordChangeRaceTestFactory> fixture)
    : AuthEndpointsTestsBase<PasswordChangeRaceTestFactory>(fixture)
{
    [Test]
    public async Task Login_WhenThePasswordIsResetAfterTheVerification_IssuesNoSession()
    {
        fixture.Factory.AfterNextVerification = () => StoreHash("reset", HashService.HashPassword("new-secret"));

        using var response = await LoginAsync("reset", "old-secret");

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.Unauthorized);
        await Assert.That(response.Headers.Contains("Set-Cookie")).IsFalse();
        await using var db = fixture.Factory.DbFactory();
        await Assert.That(await db.RefreshTokens.CountAsync(t => t.User!.Username == "reset")).IsEqualTo(0);
    }

    [Test]
    public async Task Login_WhenAnotherLoginUpgradesTheHashAfterTheVerification_StillSignsIn()
    {
        StoreHash("upgraded", HashService.HashPassword("old-secret"));
        fixture.Factory.AfterNextVerification = () => StoreHash("upgraded", HashService.HashPassword("old-secret"));

        using var response = await LoginAsync("upgraded", "old-secret");

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.OK);
        await Assert.That(response.Headers.Contains("Set-Cookie")).IsTrue();
    }

    [Test]
    public async Task UpdateMe_WhenThePasswordIsResetAfterTheVerification_KeepsTheReset()
    {
        using var login = await LoginAsync("changing", "old-secret");
        var (_, _, accessToken) = await TestAndAddRtandAtAsync(login, isLogin: true);
        var resetHash = HashService.HashPassword("set-by-admin");
        fixture.Factory.AfterNextVerification = () => StoreHash("changing", resetHash);

        using var response = await PostGraphQl(
            fixture.Client,
            "mutation { updateMe(input: { passwordChange: { currentPassword: \"old-secret\", newPassword: \"new-secret\" } }) { username } }",
            accessToken);

        await Assert.That(await response.Content.ReadAsStringAsync()).Contains("CURRENT_PASSWORD_INCORRECT");
        await using var db = fixture.Factory.DbFactory();
        var stored = await fixture.Factory.Services.GetRequiredService<AdminUsers>().All(db)
            .SingleAsync(u => u.Username == "changing");
        await Assert.That(stored.PasswordHash).IsEqualTo(resetHash);
    }

    private void StoreHash(string username, string hash)
    {
        using var db = fixture.Factory.DbFactory();
        fixture.Factory.Services.GetRequiredService<AdminUsers>().All(db)
            .Where(u => u.Username == username)
            .ExecuteUpdate(setters => setters.SetProperty(u => u.PasswordHash, hash));
    }
}
