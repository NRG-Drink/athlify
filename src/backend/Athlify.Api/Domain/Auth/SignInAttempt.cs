using System.Globalization;

namespace Athlify.Api.Domain.Auth;

/// <summary>
/// One attempt at <see cref="SignInThrottle"/>. It stays counted as a failure unless <see cref="Succeed"/> or
/// <see cref="Abandon"/> takes it back.
/// </summary>
public sealed class SignInAttempt
{
    private Action<bool>? _settle;

    internal SignInAttempt(TimeSpan retryAfter) => RetryAfter = retryAfter;

    internal SignInAttempt(Action<bool> settle) => _settle = settle;

    /// <summary>Whether the password or token may be checked.</summary>
    public bool IsAllowed => RetryAfter == TimeSpan.Zero;

    /// <summary>How long a rejected client has to wait; zero for an allowed attempt.</summary>
    public TimeSpan RetryAfter { get; }

    /// <summary>The value of the <c>Retry-After</c> header: whole seconds, rounded up.</summary>
    public string RetryAfterHeader => Math.Ceiling(RetryAfter.TotalSeconds).ToString(CultureInfo.InvariantCulture);

    public void Succeed() => Settle(succeeded: true);

    public void Abandon() => Settle(succeeded: false);

    private void Settle(bool succeeded) => Interlocked.Exchange(ref _settle, null)?.Invoke(succeeded);
}
