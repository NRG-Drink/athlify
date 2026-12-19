using Athlify.Api.Domain.Auth;
using Athlify.Model.Database;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace Athlify.Api.Tests.AuthEndpoints.Misc;

[Category("Auth")]
[ClassDataSource<AuthApiTestFixture<FreshInstanceFactory>>(Shared = SharedType.None)]
public sealed class SetupEndpointTests(AuthApiTestFixture<FreshInstanceFactory> fixture)
{
    private const string Password = "a-long-enough-password";

    private string Token => fixture.Factory.Services.GetRequiredService<SetupState>().Token!;

    private object ValidBody(string? token = null, string username = "ada", string password = Password)
        => new
        {
            token = token ?? Token,
            username,
            firstName = "Ada",
            lastName = "Lovelace",
            password,
            language = "en",
        };

    private Task<HttpResponseMessage> PostSetupAsync(object body) => fixture.Client.PostAsJsonAsync("/auth/setup", body);

    private static async Task<(string Code, string? Field)> FirstErrorAsync(HttpResponseMessage response)
    {
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var error = document.RootElement.GetProperty("errors")[0];
        var field = error.TryGetProperty("field", out var value) && value.ValueKind == JsonValueKind.String
            ? value.GetString()
            : null;
        return (error.GetProperty("code").GetString()!, field);
    }

    private async Task<int> CountUsersAsync()
    {
        await using var db = fixture.Factory.DbFactory();
        return await db.Users.IgnoreQueryFilters([AthlifyDbContext.OwnerFilter]).CountAsync();
    }

    [Test]
    public async Task Status_OnAFreshInstance_ReportsNotInitialized()
    {
        using var response = await fixture.Client.GetAsync("/auth/setup/status");
        var body = await response.Content.ReadFromJsonAsync<SetupStatusResponse>();

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.OK);
        await Assert.That(body!.Initialized).IsFalse();
        await Assert.That(response.Headers.CacheControl!.NoStore).IsTrue();
    }

    [Test]
    public async Task Status_ReturnsNothingButTheFlag()
    {
        using var response = await fixture.Client.GetAsync("/auth/setup/status");
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());

        await Assert.That(document.RootElement.EnumerateObject().Select(p => p.Name).ToArray())
            .IsEquivalentTo(["initialized"]);
    }

    [Test]
    public async Task Setup_WithTheToken_CreatesTheAdministratorWhoCanLogIn()
    {
        using var response = await PostSetupAsync(ValidBody());

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.Created);
        await using var db = fixture.Factory.DbFactory();
        var admin = await db.Users.IgnoreQueryFilters([AthlifyDbContext.OwnerFilter]).SingleAsync();
        await Assert.That(admin.Role).IsEqualTo(UserRole.Admin);
        await Assert.That(admin.Username).IsEqualTo("ada");
        await Assert.That(admin.Language).IsEqualTo(Language.En);
        await Assert.That(admin.PasswordHash).IsNotNull().And.IsNotEqualTo(Password);
        var views = await db.SavedViews.IgnoreQueryFilters([AthlifyDbContext.OwnerFilter])
            .CountAsync(v => v.UserId == admin.Id);
        await Assert.That(views).IsGreaterThan(0);

        using var login = await fixture.Client.PostAsJsonAsync("/auth/login", new { username = "ada", password = Password });
        await Assert.That(login.StatusCode).IsEqualTo(HttpStatusCode.OK);

        var status = await fixture.Client.GetFromJsonAsync<SetupStatusResponse>("/auth/setup/status");
        await Assert.That(status!.Initialized).IsTrue();
    }

    [Test]
    public async Task Setup_WithAWrongToken_IsForbiddenAndCreatesNobody()
    {
        using var response = await PostSetupAsync(ValidBody(token: "not-the-token"));

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.Forbidden);
        await Assert.That((await FirstErrorAsync(response)).Code).IsEqualTo(SetupEndpoints.TokenInvalidCode);
        await Assert.That(await CountUsersAsync()).IsEqualTo(0);
    }

    [Test]
    public async Task Setup_WithoutAToken_IsForbidden()
    {
        using var response = await PostSetupAsync(ValidBody(token: string.Empty));

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.Forbidden);
        await Assert.That(await CountUsersAsync()).IsEqualTo(0);
    }

    [Test]
    public async Task Setup_ASecondTime_IsRejectedAndTheTokenIsDead()
    {
        var token = Token;
        using var first = await PostSetupAsync(ValidBody());
        using var second = await PostSetupAsync(ValidBody(token: token, username: "grace"));

        await Assert.That(first.StatusCode).IsEqualTo(HttpStatusCode.Created);
        await Assert.That(second.StatusCode).IsEqualTo(HttpStatusCode.Conflict);
        await Assert.That((await FirstErrorAsync(second)).Code).IsEqualTo(SetupEndpoints.AlreadyCompleteCode);
        await Assert.That(await CountUsersAsync()).IsEqualTo(1);
        await Assert.That(fixture.Factory.Services.GetRequiredService<SetupState>().Token).IsNull();
    }

    [Test]
    public async Task Setup_WithAWeakPassword_ReportsThePasswordRule()
    {
        using var response = await PostSetupAsync(ValidBody(password: "short"));
        var (code, field) = await FirstErrorAsync(response);

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.BadRequest);
        await Assert.That(code).IsEqualTo(PasswordPolicy.TooShortRule);
        await Assert.That(field).IsEqualTo("password");
        await Assert.That(await CountUsersAsync()).IsEqualTo(0);
    }

    [Test]
    public async Task Setup_WithSeveralInvalidFields_ReportsAllOfThem()
    {
        using var response = await PostSetupAsync(new { token = Token, username = "has space", password = "short" });
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var fields = document.RootElement.GetProperty("errors").EnumerateArray()
            .Select(e => e.GetProperty("field").GetString())
            .ToArray();

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.BadRequest);
        await Assert.That(fields).Contains("username");
        await Assert.That(fields).Contains("password");
        await Assert.That(fields).Contains("firstName");
        await Assert.That(fields).Contains("lastName");
    }

    [Test]
    public async Task Setup_WithAnUnknownLanguage_IsRejected()
    {
        using var response = await PostSetupAsync(new
        {
            token = Token,
            username = "ada",
            firstName = "Ada",
            lastName = "Lovelace",
            password = Password,
            language = "xx",
        });

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.BadRequest);
        await Assert.That((await FirstErrorAsync(response)).Field).IsEqualTo("language");
    }

    [Test]
    public async Task Setup_WhenARegularUserHoldsTheUsername_ReportsUsernameTaken()
    {
        await using (var db = fixture.Factory.DbFactory())
        {
            db.Users.Add(new User { Username = "ada", Role = UserRole.User, PasswordHash = "x" });
            await db.SaveChangesAsync();
        }

        using var response = await PostSetupAsync(ValidBody());

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.Conflict);
        await Assert.That(await FirstErrorAsync(response)).IsEqualTo(("USERNAME_TAKEN", "username"));
    }

    [Test]
    public async Task Setup_WithSimultaneousRequests_CreatesExactlyOneAdministrator()
    {
        var token = Token;
        var responses = await Task.WhenAll(Enumerable.Range(0, 8)
            .Select(i => PostSetupAsync(ValidBody(token: token, username: $"admin{i}"))));

        var statuses = responses.Select(r => r.StatusCode).ToArray();
        await Assert.That(statuses.Count(s => s == HttpStatusCode.Created)).IsEqualTo(1);
        await Assert.That(statuses.Count(s => s == HttpStatusCode.Conflict)).IsEqualTo(7);
        await using var db = fixture.Factory.DbFactory();
        await Assert.That(await db.Users.IgnoreQueryFilters([AthlifyDbContext.OwnerFilter])
            .CountAsync(u => u.Role == UserRole.Admin)).IsEqualTo(1);
    }

    [Test]
    public async Task Setup_WhenAnotherAdministratorAppearsMeanwhile_IsRejected()
    {
        var token = Token;
        await using (var db = fixture.Factory.DbFactory())
        {
            db.Users.Add(new User { Username = "other", Role = UserRole.Admin, PasswordHash = "x" });
            await db.SaveChangesAsync();
        }

        using var response = await PostSetupAsync(ValidBody(token: token));

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.Conflict);
        await Assert.That(await CountUsersAsync()).IsEqualTo(1);
    }

    [Test]
    public async Task Setup_AfterThirtyWrongTokens_RejectsEvenTheRightToken()
    {
        var token = Token;
        for (var i = 0; i < 30; i++)
        {
            using var wrong = await PostSetupAsync(ValidBody(token: "not-the-token"));
            await Assert.That(wrong.StatusCode).IsEqualTo(HttpStatusCode.Forbidden);
        }

        using var response = await PostSetupAsync(ValidBody(token: token));

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.TooManyRequests);
        await Assert.That(response.Headers.RetryAfter).IsNotNull();
        await Assert.That((await FirstErrorAsync(response)).Code).IsEqualTo(SetupEndpoints.TooManyAttemptsCode);
        await Assert.That(await CountUsersAsync()).IsEqualTo(0);
    }

    [Test]
    public async Task Setup_WithTheRightTokenButInvalidFields_IsNotCounted()
    {
        for (var i = 0; i < 31; i++)
        {
            using var invalid = await PostSetupAsync(ValidBody(password: "short"));
            await Assert.That(invalid.StatusCode).IsEqualTo(HttpStatusCode.BadRequest);
        }
    }
}
