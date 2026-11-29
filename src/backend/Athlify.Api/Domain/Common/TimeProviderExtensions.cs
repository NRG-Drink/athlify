namespace Athlify.Api.Domain.Common;

/// <summary>The server's calendar day, read from the injected clock so tests can fix it.</summary>
public static class TimeProviderExtensions
{
    public static DateOnly UtcToday(this TimeProvider timeProvider) =>
        DateOnly.FromDateTime(timeProvider.GetUtcNow().UtcDateTime);
}
