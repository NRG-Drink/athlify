using Microsoft.EntityFrameworkCore;
using System.Net;

namespace Athlify.Api.Tests.Auth.Limiter;

[ClassDataSource<AuthApiTestFixture<LimiterFactory>>(Shared = SharedType.None)]
[Category("#Unit")]
[Category("Auth")]
public sealed class SignInLimiterEndpointTests(AuthApiTestFixture<LimiterFactory> fixture)
{
    private SignInRequestsHelper Requests => new(fixture.Client);

    [Test]
    public async Task AfterFiveFailures_EvenTheRightPasswordIsRejectedWithRetryAfter()
    {
        var failures = await Requests.FailAsync(5);

        using var response = await Requests.SignInAsync("test", "test");

        await Assert.That(failures).All(status => status == HttpStatusCode.Unauthorized);
        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.TooManyRequests);
        await Assert.That(response.Headers.RetryAfter!.Delta).IsEqualTo(TimeSpan.FromMinutes(15));
        await Assert.That(response.Headers.Contains("Set-Cookie")).IsFalse();
    }

    [Test]
    public async Task WhileOneAccountIsLimited_AnotherUserCanSignIn()
    {
        await Requests.FailAsync(5);

        using var response = await Requests.SignInAsync("other", "other");

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.OK);
    }

    [Test]
    public async Task WhileOneAddressIsLimited_TheAccountCanSignInFromAnother()
    {
        await Requests.FailAsync(5);

        using var response = await Requests.SignInAsync("test", "test", "198.51.100.2");

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.OK);
    }

    [Test]
    public async Task AnUnknownUsernameIsLimitedLikeAKnownOne()
    {
        var statuses = await Requests.FailAsync(6, "nobody");

        await Assert.That(statuses.Take(5)).All(status => status == HttpStatusCode.Unauthorized);
        await Assert.That(statuses[5]).IsEqualTo(HttpStatusCode.TooManyRequests);
    }

    [Test]
    public async Task AfterTheWindow_TheAccountCanSignInAgain()
    {
        await Requests.FailAsync(5);
        fixture.Factory.Clock.Now += TimeSpan.FromMinutes(15);

        using var response = await Requests.SignInAsync("test", "test");

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.OK);
    }

    [Test]
    public async Task ASuccessfulSignInForgetsTheEarlierFailuresOfTheAccount()
    {
        await Requests.FailAsync(4);
        using var success = await Requests.SignInAsync("test", "test");

        var statuses = await Requests.FailAsync(5);

        await Assert.That(success.StatusCode).IsEqualTo(HttpStatusCode.OK);
        await Assert.That(statuses).All(status => status == HttpStatusCode.Unauthorized);
    }

    [Test]
    public async Task AfterThirtyFailuresAcrossAccounts_TheAddressIsLimited()
    {
        await FailAcrossAccountsAsync(6);

        using var response = await Requests.SignInAsync("test", "test");

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.TooManyRequests);
    }

    [Test]
    public async Task ASuccessfulSignInDoesNotResetTheAddress()
    {
        await FailAcrossAccountsAsync(5);
        await Requests.FailAsync(4, "guess5");
        using var own = await Requests.SignInAsync("other", "other");
        var last = await Requests.FailAsync(2, "guess6");

        await Assert.That(own.StatusCode).IsEqualTo(HttpStatusCode.OK);
        await Assert.That(last).IsEquivalentTo([HttpStatusCode.Unauthorized, HttpStatusCode.TooManyRequests]);
    }

    [Test]
    public async Task AttemptsThatFailWithAServerErrorAreNotCounted()
    {
        await using (var db = fixture.Factory.DbFactory())
        {
            await db.Database.ExecuteSqlRawAsync("ALTER TABLE Users RENAME TO UsersUnavailable");
        }

        var statuses = await Requests.FailAsync(6);

        await Assert.That(statuses).All(status => status == HttpStatusCode.InternalServerError);
    }

    [Test]
    public async Task WithoutTheSwitch_AForwardedAddressIsIgnored()
    {
        await Requests.FailAsync(5, forwardedFor: "203.0.113.1");

        using var response = await Requests.SignInAsync("test", "test", forwardedFor: "203.0.113.2");

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.TooManyRequests);
    }

    private async Task FailAcrossAccountsAsync(int accounts)
    {
        for (var user = 0; user < accounts; user++)
        {
            await Requests.FailAsync(5, $"guess{user}");
        }
    }
}
