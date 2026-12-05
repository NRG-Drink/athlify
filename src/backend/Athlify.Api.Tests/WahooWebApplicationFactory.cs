using Athlify.Api.Domain.Wahoo;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace Athlify.Api.Tests;

/// <summary>The InMemory test host with a Wahoo encryption key, a scripted Wahoo and a clock tests can move.</summary>
public class WahooWebApplicationFactory(bool configured = true) : MyWebApplicationFactory
{
    public static readonly string EncryptionKey = Convert.ToBase64String(new byte[32]);

    public ScriptedWahooApi Wahoo { get; } = new();

    public FixedTimeProvider Clock { get; } = new(new DateTimeOffset(2026, 6, 30, 12, 0, 0, TimeSpan.Zero));

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.ConfigureServices(services =>
        {
            services.Configure<WahooOptions>(options =>
            {
                options.EncryptionKey = configured ? EncryptionKey : null;
            });
            services.RemoveAll<IWahooApi>();
            services.AddSingleton<IWahooApi>(Wahoo);
            services.RemoveAll<TimeProvider>();
            services.AddSingleton<TimeProvider>(Clock);
        });
    }
}

/// <summary>A Wahoo whose answers a test chooses and whose calls it can count.</summary>
public sealed class ScriptedWahooApi : IWahooApi
{
    private int _refreshes;

    public long UserId { get; set; } = 60462;
    public bool CanReadWorkouts { get; set; } = true;
    public WahooFailure? ExchangeFailure { get; set; }
    public WahooFailure? RefreshFailure { get; set; }
    public WahooFailure? DeauthorizeFailure { get; set; }
    public WahooFailure? UserFailure { get; set; }
    public int Refreshes => _refreshes;
    public List<string> Deauthorized { get; } = [];
    public List<WahooWorkout> Workouts { get; } = [];
    public WahooFailure? WorkoutsFailure { get; set; }
    public List<int> RequestedPages { get; } = [];

    /// <summary>Caps the page size so tests can force several pages.</summary>
    public int MaxPerPage { get; set; } = int.MaxValue;

    public WahooApp? ExchangedWith { get; private set; }
    public string? ExchangedRedirectUri { get; private set; }

    public Uri AuthorizeUrl(string clientId, string redirectUri, string state) =>
        new($"https://wahoo.test/authorize?client_id={clientId}&state={Uri.EscapeDataString(state)}");

    public Task<WahooTokens> ExchangeCodeAsync(
        WahooApp app,
        string redirectUri,
        string code,
        CancellationToken cancellationToken)
    {
        ExchangedWith = app;
        ExchangedRedirectUri = redirectUri;
        return ExchangeFailure is { } failure
            ? throw new WahooApiException(failure)
            : Task.FromResult(new WahooTokens($"access-{code}", $"refresh-{code}", TimeSpan.FromHours(2)));
    }

    public async Task<WahooTokens> RefreshAsync(WahooApp app, string refreshToken, CancellationToken cancellationToken)
    {
        if (RefreshFailure is { } failure)
        {
            throw new WahooApiException(failure);
        }

        var number = Interlocked.Increment(ref _refreshes);
        await Task.Delay(50, cancellationToken);
        return new WahooTokens($"access-{number}", $"refresh-{number}", TimeSpan.FromHours(2));
    }

    public Task<long> GetUserIdAsync(string accessToken, CancellationToken cancellationToken) =>
        UserFailure is { } failure ? throw new WahooApiException(failure) : Task.FromResult(UserId);

    public Task EnsureWorkoutsReadableAsync(string accessToken, CancellationToken cancellationToken) =>
        CanReadWorkouts ? Task.CompletedTask : throw new WahooApiException(WahooFailure.Forbidden);

    public Task<WahooWorkoutPage> GetWorkoutsAsync(
        string accessToken,
        int page,
        int perPage,
        CancellationToken cancellationToken)
    {
        if (WorkoutsFailure is { } failure)
        {
            throw new WahooApiException(failure);
        }

        RequestedPages.Add(page);
        var size = Math.Min(perPage, MaxPerPage);
        return Task.FromResult(new WahooWorkoutPage(Workouts.Skip((page - 1) * size).Take(size).ToList(), Workouts.Count));
    }

    public Task DeauthorizeAsync(string accessToken, CancellationToken cancellationToken)
    {
        if (DeauthorizeFailure is { } failure)
        {
            throw new WahooApiException(failure);
        }

        Deauthorized.Add(accessToken);
        return Task.CompletedTask;
    }
}
