namespace Athlify.Api.Tests.Infrastructure;

/// <summary>A clock that always returns the same instant.</summary>
public sealed class FixedTimeProvider(DateTimeOffset utcNow) : TimeProvider
{
    /// <summary>The instant the clock stands at until a test moves it.</summary>
    public DateTimeOffset Now { get; set; } = utcNow;

    public override DateTimeOffset GetUtcNow() => Now;
}
