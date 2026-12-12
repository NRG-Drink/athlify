using System.Net;
using System.Net.Sockets;
using Athlify.Api.Domain.Users;
using Microsoft.Extensions.Options;

namespace Athlify.Api.Domain.Auth;

/// <summary>
/// Counts failed sign-ins in memory, per account and client address and per client address, never per account alone,
/// so that nobody can lock out the owner of an account from another address. An attempt is counted before the
/// password is checked and taken back when it turns out to be right, so that parallel guesses cannot pass the limit.
/// An attempt without a user name, such as a setup token, counts for the client address only.
/// </summary>
public sealed class SignInThrottle(
    IOptions<SignInLimitOptions> options,
    TimeProvider clock,
    ILogger<SignInThrottle> logger)
{
    /// <summary>Bytes of an IPv6 address that name its /64 network, which one client usually owns as a whole.</summary>
    private const int IPv6NetworkBytes = 8;

    private readonly Lock _gate = new();
    private readonly Dictionary<CounterKey, Counter> _counters = [];
    private DateTimeOffset _nextSweep;

    public SignInAttempt TryBegin(IPAddress? address, string? username)
    {
        var limits = options.Value;
        var window = TimeSpan.FromMinutes(limits.WindowMinutes);
        var client = NameClient(address);
        var addressKey = new CounterKey(client, null);
        CounterKey? accountKey = username is { Length: <= UserAdminValidation.MaxUsernameLength }
            ? new CounterKey(client, username)
            : null;

        lock (_gate)
        {
            var now = clock.GetUtcNow();
            RemoveExpired(now, window);

            var fromAddress = FindLive(addressKey, now);
            var fromAccount = accountKey is { } key ? FindLive(key, now) : null;
            var retryAfter = Longest(
                Block(fromAddress, limits.MaxFailuresPerAddress, "client address", client, now),
                Block(fromAccount, limits.MaxFailuresPerAccount, "account and client address", client, now));
            if (retryAfter > TimeSpan.Zero)
            {
                return new SignInAttempt(retryAfter);
            }

            var countedAddress = Count(addressKey, fromAddress, now + window);
            var countedAccount = accountKey is { } counted ? Count(counted, fromAccount, now + window) : null;
            return new SignInAttempt(succeeded => Settle(countedAddress, countedAccount, succeeded));
        }
    }

    private void Settle(Counter address, Counter? account, bool succeeded)
    {
        lock (_gate)
        {
            TakeBack(address);
            if (account is null)
            {
                return;
            }

            if (succeeded)
            {
                Remove(account);
            }
            else
            {
                TakeBack(account);
            }
        }
    }

    private static string NameClient(IPAddress? address)
    {
        if (address is null)
        {
            return "unknown";
        }

        if (address.IsIPv4MappedToIPv6)
        {
            return address.MapToIPv4().ToString();
        }

        if (address.AddressFamily != AddressFamily.InterNetworkV6)
        {
            return address.ToString();
        }

        var bytes = address.GetAddressBytes();
        Array.Clear(bytes, IPv6NetworkBytes, bytes.Length - IPv6NetworkBytes);
        return $"{new IPAddress(bytes)}/64";
    }

    private static TimeSpan Longest(TimeSpan first, TimeSpan second) => first > second ? first : second;

    private TimeSpan Block(Counter? counter, int limit, string kind, string client, DateTimeOffset now)
    {
        if (counter is null || counter.Failures < limit)
        {
            return TimeSpan.Zero;
        }

        if (!counter.IsReported)
        {
            counter.IsReported = true;
            logger.LogWarning(
                "Too many failed sign-ins: the limit per {LimitKind} is reached for {ClientAddress} until {BlockedUntil:u}.",
                kind,
                client,
                counter.ExpiresAt);
        }

        return counter.ExpiresAt - now;
    }

    private Counter? FindLive(CounterKey key, DateTimeOffset now) =>
        _counters.TryGetValue(key, out var counter) && counter.ExpiresAt > now ? counter : null;

    private Counter Count(CounterKey key, Counter? live, DateTimeOffset expiresAt)
    {
        var counter = live ?? (_counters[key] = new Counter(key, expiresAt));
        counter.Failures++;
        return counter;
    }

    private void TakeBack(Counter counter)
    {
        if (--counter.Failures == 0)
        {
            Remove(counter);
        }
    }

    private void Remove(Counter counter)
    {
        if (_counters.TryGetValue(counter.Key, out var current) && current == counter)
        {
            _counters.Remove(counter.Key);
        }
    }

    private void RemoveExpired(DateTimeOffset now, TimeSpan window)
    {
        if (now < _nextSweep)
        {
            return;
        }

        foreach (var (key, counter) in _counters)
        {
            if (counter.ExpiresAt <= now)
            {
                _counters.Remove(key);
            }
        }

        _nextSweep = now + window;
    }

    /// <summary>A client address, with the user name for the count of one account.</summary>
    private readonly record struct CounterKey(string Client, string? Username);

    /// <summary>The counted attempts of one window; a new window gets a new instance.</summary>
    private sealed class Counter(CounterKey key, DateTimeOffset expiresAt)
    {
        /// <summary>Where the counter is stored.</summary>
        public CounterKey Key { get; } = key;

        /// <summary>Failed attempts and attempts that are still being checked.</summary>
        public int Failures { get; set; }

        /// <summary>Whether the block of this window is already logged.</summary>
        public bool IsReported { get; set; }

        /// <summary>End of the window.</summary>
        public DateTimeOffset ExpiresAt { get; } = expiresAt;
    }
}
