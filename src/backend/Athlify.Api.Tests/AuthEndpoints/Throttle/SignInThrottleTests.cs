using System.Net;
using Athlify.Api.Domain.Auth;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace Athlify.Api.Tests.AuthEndpoints.Throttle;

[Category("Auth")]
public sealed class SignInThrottleTests
{
    private readonly FixedTimeProvider _clock = new(new DateTimeOffset(2026, 6, 30, 12, 0, 0, TimeSpan.Zero));
    private static readonly IPAddress Address = IPAddress.Parse("198.51.100.1");

    private SignInThrottle NewThrottle(ILogger<SignInThrottle>? logger = null) => new(
        Options.Create(new SignInLimitOptions()),
        _clock,
        logger ?? NullLogger<SignInThrottle>.Instance);

    private static int CountAllowed(SignInThrottle throttle, IPAddress address, string username, int attempts) =>
        Enumerable.Range(0, attempts).Count(_ => throttle.TryBegin(address, username).IsAllowed);

    [Test]
    public async Task ParallelAttemptsNeverPassTheLimit()
    {
        var throttle = NewThrottle();
        var allowed = 0;

        Parallel.For(0, 50, new ParallelOptions { MaxDegreeOfParallelism = 50 }, _ =>
        {
            if (throttle.TryBegin(Address, "test").IsAllowed)
            {
                Interlocked.Increment(ref allowed);
            }
        });

        await Assert.That(allowed).IsEqualTo(5);
    }

    [Test]
    [Arguments("::ffff:198.51.100.1", "::ffff:198.51.100.2", true)]
    [Arguments("::ffff:198.51.100.1", "198.51.100.1", false)]
    [Arguments("2001:db8:1:2::1", "2001:db8:1:2:ffff:ffff:ffff:ffff", false)]
    [Arguments("2001:db8:1:2::1", "2001:db8:1:3::1", true)]
    public async Task AnAddressSharesTheLimitOnlyWithTheSameClient(string blocked, string other, bool isAllowed)
    {
        var throttle = NewThrottle();
        CountAllowed(throttle, IPAddress.Parse(blocked), "test", 5);

        await Assert.That(throttle.TryBegin(IPAddress.Parse(other), "test").IsAllowed).IsEqualTo(isAllowed);
    }

    [Test]
    public async Task AnOverlongUsernameIsCountedForTheAddressOnly()
    {
        var throttle = NewThrottle();

        var allowed = CountAllowed(throttle, Address, new string('a', 101), 31);

        await Assert.That(allowed).IsEqualTo(30);
    }

    [Test]
    public async Task RejectedAttemptsDoNotExtendTheBlock()
    {
        var throttle = NewThrottle();
        CountAllowed(throttle, Address, "test", 5);
        _clock.Now += TimeSpan.FromMinutes(10);

        var rejected = throttle.TryBegin(Address, "test");

        await Assert.That(rejected.RetryAfter).IsEqualTo(TimeSpan.FromMinutes(5));
    }

    [Test]
    public async Task AnAttemptSettlesOnlyOnce()
    {
        var throttle = NewThrottle();
        CountAllowed(throttle, Address, "test", 3);
        var attempt = throttle.TryBegin(Address, "test");

        attempt.Abandon();
        attempt.Abandon();

        await Assert.That(CountAllowed(throttle, Address, "test", 5)).IsEqualTo(2);
    }

    [Test]
    public async Task ALateResultDoesNotChangeTheNextWindow()
    {
        var throttle = NewThrottle();
        var early = throttle.TryBegin(Address, "test");
        _clock.Now += TimeSpan.FromMinutes(15);
        CountAllowed(throttle, Address, "test", 4);

        early.Abandon();

        await Assert.That(CountAllowed(throttle, Address, "test", 5)).IsEqualTo(1);
    }

    [Test]
    public async Task ABlockIsLoggedOnceWithoutTheUsername()
    {
        var logger = new CollectingLogger<SignInThrottle>();
        var throttle = NewThrottle(logger);

        CountAllowed(throttle, Address, "secret-name", 8);

        await Assert.That(logger.Messages).Count().IsEqualTo(1);
        await Assert.That(logger.Messages[0]).StartsWith("Warning:").And.Contains("198.51.100.1");
        await Assert.That(logger.Messages[0]).DoesNotContain("secret-name");
    }
}
