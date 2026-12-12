using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Tests.AuthEndpoints.Throttle;

internal static class SignInRequests
{
    public static async Task<HttpResponseMessage> SignInAsync(
        this HttpClient client,
        string username,
        string password,
        string address = "198.51.100.1",
        string? forwardedFor = null)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, "/auth/login")
        {
            Content = JsonContent.Create(new { username, password }),
        };
        request.Headers.Add(ThrottleFactory.AddressHeader, address);
        if (forwardedFor is not null)
        {
            request.Headers.Add("X-Forwarded-For", forwardedFor);
        }

        return await client.SendAsync(request);
    }

    public static async Task<HttpStatusCode[]> FailAsync(
        this HttpClient client,
        int times,
        string username = "test",
        string address = "198.51.100.1",
        string? forwardedFor = null)
    {
        var statuses = new List<HttpStatusCode>();
        for (var i = 0; i < times; i++)
        {
            using var response = await client.SignInAsync(username, "wrong", address, forwardedFor);
            statuses.Add(response.StatusCode);
        }

        return [.. statuses];
    }

    public static async Task FailAcrossAccountsAsync(this HttpClient client, int accounts)
    {
        for (var user = 0; user < accounts; user++)
        {
            await client.FailAsync(5, $"guess{user}");
        }
    }
}

[Category("Auth")]
[ClassDataSource<AuthApiTestFixture<ThrottleFactory>>(Shared = SharedType.None)]
public sealed class SignInThrottleEndpointTests(AuthApiTestFixture<ThrottleFactory> fixture)
{
    [Test]
    public async Task AfterFiveFailures_EvenTheRightPasswordIsRejectedWithRetryAfter()
    {
        var failures = await fixture.Client.FailAsync(5);

        using var response = await fixture.Client.SignInAsync("test", "test");

        await Assert.That(failures).All(status => status == HttpStatusCode.Unauthorized);
        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.TooManyRequests);
        await Assert.That(response.Headers.RetryAfter!.Delta).IsEqualTo(TimeSpan.FromMinutes(15));
        await Assert.That(response.Headers.Contains("Set-Cookie")).IsFalse();
    }

    [Test]
    public async Task WhileOneAccountIsLimited_AnotherUserCanSignIn()
    {
        await fixture.Client.FailAsync(5);

        using var response = await fixture.Client.SignInAsync("other", "other");

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.OK);
    }

    [Test]
    public async Task WhileOneAddressIsLimited_TheAccountCanSignInFromAnother()
    {
        await fixture.Client.FailAsync(5);

        using var response = await fixture.Client.SignInAsync("test", "test", "198.51.100.2");

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.OK);
    }

    [Test]
    public async Task AnUnknownUsernameIsLimitedLikeAKnownOne()
    {
        var statuses = await fixture.Client.FailAsync(6, "nobody");

        await Assert.That(statuses.Take(5)).All(status => status == HttpStatusCode.Unauthorized);
        await Assert.That(statuses[5]).IsEqualTo(HttpStatusCode.TooManyRequests);
    }

    [Test]
    public async Task AfterTheWindow_TheAccountCanSignInAgain()
    {
        await fixture.Client.FailAsync(5);
        fixture.Factory.Clock.Now += TimeSpan.FromMinutes(15);

        using var response = await fixture.Client.SignInAsync("test", "test");

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.OK);
    }

    [Test]
    public async Task ASuccessfulSignInForgetsTheEarlierFailuresOfTheAccount()
    {
        await fixture.Client.FailAsync(4);
        using var success = await fixture.Client.SignInAsync("test", "test");

        var statuses = await fixture.Client.FailAsync(5);

        await Assert.That(success.StatusCode).IsEqualTo(HttpStatusCode.OK);
        await Assert.That(statuses).All(status => status == HttpStatusCode.Unauthorized);
    }

    [Test]
    public async Task AfterThirtyFailuresAcrossAccounts_TheAddressIsLimited()
    {
        await fixture.Client.FailAcrossAccountsAsync(6);

        using var response = await fixture.Client.SignInAsync("test", "test");

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.TooManyRequests);
    }

    [Test]
    public async Task ASuccessfulSignInDoesNotResetTheAddress()
    {
        await fixture.Client.FailAcrossAccountsAsync(5);
        await fixture.Client.FailAsync(4, "guess5");
        using var own = await fixture.Client.SignInAsync("other", "other");
        var last = await fixture.Client.FailAsync(2, "guess6");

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

        var statuses = await fixture.Client.FailAsync(6);

        await Assert.That(statuses).All(status => status == HttpStatusCode.InternalServerError);
    }

    [Test]
    public async Task WithoutTheSwitch_AForwardedAddressIsIgnored()
    {
        await fixture.Client.FailAsync(5, forwardedFor: "203.0.113.1");

        using var response = await fixture.Client.SignInAsync("test", "test", forwardedFor: "203.0.113.2");

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.TooManyRequests);
    }
}

[Category("Auth")]
[ClassDataSource<AuthApiTestFixture<ProxiedThrottleFactory>>(Shared = SharedType.None)]
public sealed class SignInThrottleProxyTests(AuthApiTestFixture<ProxiedThrottleFactory> fixture)
{
    [Test]
    public async Task ClientsBehindTheProxyAreCountedSeparately()
    {
        await fixture.Client.FailAsync(5, forwardedFor: "203.0.113.1");

        using var blocked = await fixture.Client.SignInAsync("test", "test", forwardedFor: "203.0.113.1");
        using var other = await fixture.Client.SignInAsync("test", "test", forwardedFor: "203.0.113.2");

        await Assert.That(blocked.StatusCode).IsEqualTo(HttpStatusCode.TooManyRequests);
        await Assert.That(other.StatusCode).IsEqualTo(HttpStatusCode.OK);
    }

    [Test]
    public async Task AnAddressAddedByTheClientDoesNotLiftTheBlock()
    {
        await fixture.Client.FailAsync(5, forwardedFor: "203.0.113.1");

        using var response = await fixture.Client.SignInAsync("test", "test", forwardedFor: "192.0.2.99, 203.0.113.1");

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.TooManyRequests);
    }
}
