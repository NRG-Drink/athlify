using Athlify.Api.Domain.Auth;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using System.Net;

namespace Athlify.Api.Tests.Auth.Misc;

[ClassDataSource<AuthApiTestFixture<MiscTestFactory>>(Shared = SharedType.None)]
[Category("#Unit")]
[Category("Auth")]
public sealed class AuthServerErrorTests(AuthApiTestFixture<MiscTestFactory> fixture)
{
    /// <summary>The logger category of the exception handler that <c>UseErrorHandling</c> adds.</summary>
    private const string ExceptionHandlerCategory = "Microsoft.AspNetCore.Diagnostics.ExceptionHandlerMiddleware";
    private const string ProblemContentType = "application/problem+json";
    private const string HideUsers = "ALTER TABLE Users RENAME TO UsersUnavailable";
    private const string HideRefreshTokens = "ALTER TABLE RefreshTokens RENAME TO RefreshTokensUnavailable";

    private static readonly string RefreshCookie = $"{new CookieService().RefreshTokenCookieName}=some-token";

    [Test]
    public async Task ALoginServerErrorIsAProblemResponseWithoutDetails()
    {
        await BreakDatabaseAsync(HideUsers);

        using var response = await fixture.Client.PostAsync("/auth/login", JsonContent.Create(new { username = "test", password = "test" }));

        await AssertProblemWithoutDetailsAsync(response);
        await AssertExceptionLoggedAsync();
    }

    [Test]
    public async Task ARefreshServerErrorIsAProblemResponseWithoutDetails()
    {
        await BreakDatabaseAsync(HideRefreshTokens);

        using var response = await PostWithCookieAsync("/auth/refresh");

        await AssertProblemWithoutDetailsAsync(response);
        await AssertExceptionLoggedAsync();
    }

    [Test]
    public async Task ALogoutServerErrorIsAProblemResponseWithoutDetails()
    {
        await BreakDatabaseAsync(HideRefreshTokens);

        using var response = await PostWithCookieAsync("/auth/logout");

        await AssertProblemWithoutDetailsAsync(response);
        await AssertExceptionLoggedAsync();
    }

    private async Task BreakDatabaseAsync(string sql)
    {
        await using var db = fixture.Factory.DbFactory();
        await db.Database.ExecuteSqlRawAsync(sql);
    }

    private async Task<HttpResponseMessage> PostWithCookieAsync(string path)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, path);
        request.Headers.Add("Cookie", RefreshCookie);
        return await fixture.Client.SendAsync(request);
    }

    private async Task AssertExceptionLoggedAsync()
        => await Assert.That(fixture.Factory.Log.Entries)
            .Contains(entry => entry.Category == ExceptionHandlerCategory && entry.Level == LogLevel.Error && entry.Exception is not null);

    private static async Task AssertProblemWithoutDetailsAsync(HttpResponseMessage response)
    {
        var body = await response.Content.ReadAsStringAsync();

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.InternalServerError);
        await Assert.That(response.Content.Headers.ContentType?.MediaType).IsEqualTo(ProblemContentType);
        await Assert.That(body).DoesNotContain("no such table");
    }
}
