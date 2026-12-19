using Athlify.Api.Domain.Auth;
using Athlify.Api.Domain.Users;
using Athlify.Model.Database;
using Athlify.Model.Users;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using System.Net;

namespace Athlify.Api.Tests.AuthEndpoints.PasswordChange;

public class PasswordChangeRaceTestFactory : AuthApiFactory
{
    public override string ContentRootPath => Path.Combine(RootPath, "PasswordChange");

    protected override Action<AthlifyDbContext> SeedDbFunc { get; set; } = db =>
    {
        AddTestUser(db, "reset", "old-secret");
        AddTestUser(db, "changing", "old-secret");
        AddTestUser(db, "upgraded", "old-secret");
    };

    /// <summary>Runs once, right after the next password verification and before the login goes on.</summary>
    public Action? AfterNextVerification { get; set; }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.ConfigureServices(services => services.AddSingleton<IHashService>(provider =>
            new InterruptibleHashService(new HashService(provider.GetRequiredService<IPasswordHasher<User>>()), this)));
    }

    private sealed class InterruptibleHashService(IHashService inner, PasswordChangeRaceTestFactory factory) : IHashService
    {
        public string HashPassword(string password) => inner.HashPassword(password);

        public string HashToken(string token) => inner.HashToken(token);

        public PasswordVerificationResult VerifyPassword(string password, string? storedHash)
        {
            var result = inner.VerifyPassword(password, storedHash);
            var interruption = factory.AfterNextVerification;
            factory.AfterNextVerification = null;
            interruption?.Invoke();
            return result;
        }
    }
}

[Category("Auth")]
[NotInParallel(nameof(AuthEndpointTestsPasswordChangeRace))]
[ClassDataSource<AuthApiTestFixture<PasswordChangeRaceTestFactory>>(Shared = SharedType.PerClass)]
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
