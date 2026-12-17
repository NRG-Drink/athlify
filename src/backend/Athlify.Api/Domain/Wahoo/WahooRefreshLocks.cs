using System.Collections.Concurrent;

namespace Athlify.Api.Domain.Wahoo;

/// <summary>One lock per user, so that a refresh token is spent once. Assumes a single app instance.</summary>
public sealed class WahooRefreshLocks
{
    private readonly ConcurrentDictionary<int, SemaphoreSlim> _locks = new();

    public SemaphoreSlim For(int userId) => _locks.GetOrAdd(userId, _ => new SemaphoreSlim(1, 1));
}
