using Athlify.Api.Domain.Auth;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace Athlify.Api.Tests.Auth.Limiter;

[Category("#Unit")]
[Category("Auth")]
public sealed class SignInLimiterTests
{
    private readonly FixedTimeProvider _clock = new(new DateTimeOffset(2026, 6, 30, 12, 0, 0, TimeSpan.Zero));
    private const string Key = "client-a";

    private SignInLimiter NewLimiter(ILogger<SignInLimiter>? logger = null)
        => new(
            Options.Create(new SignInLimitOptions()),
            _clock,
            logger ?? NullLogger<SignInLimiter>.Instance);

    private static int CountAllowed(SignInLimiter limiter, string key, string username, int attempts)
        => Enumerable.Range(0, attempts).Count(_ => limiter.ReserveAttempt(key, username).IsAllowed);

    [Test]
    public async Task ParallelAttemptsNeverPassTheLimit()
    {
        var limiter = NewLimiter();
        var allowed = 0;

        Parallel.For(0, 50, new ParallelOptions { MaxDegreeOfParallelism = 50 }, _ =>
        {
            if (limiter.ReserveAttempt(Key, "test").IsAllowed)
            {
                Interlocked.Increment(ref allowed);
            }
        });

        await Assert.That(allowed).IsEqualTo(5);
    }

    [Test]
    public async Task ABlockedKeyDoesNotBlockAnotherKey()
    {
        var limiter = NewLimiter();
        CountAllowed(limiter, Key, "test", 5);

        await Assert.That(limiter.ReserveAttempt("client-b", "test").IsAllowed).IsTrue();
    }

    [Test]
    public async Task AnOverlongUsernameIsCountedForTheAddressOnly()
    {
        var limiter = NewLimiter();

        var allowed = CountAllowed(limiter, Key, new string('a', 101), 31);

        await Assert.That(allowed).IsEqualTo(30);
    }

    [Test]
    public async Task RejectedAttemptsDoNotExtendTheBlock()
    {
        var limiter = NewLimiter();
        CountAllowed(limiter, Key, "test", 5);
        _clock.Now += TimeSpan.FromMinutes(10);

        var rejected = limiter.ReserveAttempt(Key, "test");

        await Assert.That(rejected.RetryAfter).IsEqualTo(TimeSpan.FromMinutes(5));
    }

    [Test]
    public async Task AnAttemptSettlesOnlyOnce()
    {
        var limiter = NewLimiter();
        CountAllowed(limiter, Key, "test", 3);
        var attempt = limiter.ReserveAttempt(Key, "test");

        attempt.Abandon();
        attempt.Abandon();

        await Assert.That(CountAllowed(limiter, Key, "test", 5)).IsEqualTo(2);
    }

    [Test]
    public async Task ALateResultDoesNotChangeTheNextWindow()
    {
        var limiter = NewLimiter();
        var early = limiter.ReserveAttempt(Key, "test");
        _clock.Now += TimeSpan.FromMinutes(15);
        CountAllowed(limiter, Key, "test", 4);

        early.Abandon();

        await Assert.That(CountAllowed(limiter, Key, "test", 5)).IsEqualTo(1);
    }

    [Test]
    public async Task ABlockIsLoggedOnceWithoutTheUsername()
    {
        var logger = new CollectingLogger<SignInLimiter>();
        var limiter = NewLimiter(logger);

        CountAllowed(limiter, Key, "secret-name", 8);

        await Assert.That(logger.Messages).Count().IsEqualTo(1);
        await Assert.That(logger.Messages[0]).StartsWith("Warning:").And.Contains(Key);
        await Assert.That(logger.Messages[0]).DoesNotContain("secret-name");
    }
}
