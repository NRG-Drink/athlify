using System.Net;

namespace Athlify.Api.Tests.Auth.Limiter;

[ClassDataSource<AuthApiTestFixture<ProxiedLimiterFactory>>(Shared = SharedType.None)]
[Category("#Unit")]
[Category("Auth")]
public sealed class SignInLimiterProxyTests(AuthApiTestFixture<ProxiedLimiterFactory> fixture)
{
    private SignInRequestsHelper Requests => new(fixture.Client);

    [Test]
    public async Task ClientsBehindTheProxyAreCountedSeparately()
    {
        await Requests.FailAsync(5, forwardedFor: "203.0.113.1");

        using var blocked = await Requests.SignInAsync("test", "test", forwardedFor: "203.0.113.1");
        using var other = await Requests.SignInAsync("test", "test", forwardedFor: "203.0.113.2");

        await Assert.That(blocked.StatusCode).IsEqualTo(HttpStatusCode.TooManyRequests);
        await Assert.That(other.StatusCode).IsEqualTo(HttpStatusCode.OK);
    }

    [Test]
    public async Task AnAddressAddedByTheClientDoesNotLiftTheBlock()
    {
        await Requests.FailAsync(5, forwardedFor: "203.0.113.1");

        using var response = await Requests.SignInAsync("test", "test", forwardedFor: "192.0.2.99, 203.0.113.1");

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.TooManyRequests);
    }
}
