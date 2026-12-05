using System.Collections.Concurrent;
using GreenDonut;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace Athlify.Api.Tests;

/// <summary>
/// The InMemory test host with a fixed "today" and a record of every DataLoader batch, for the calculated Garage
/// fields (distances and maintenance status).
/// </summary>
public class GarageWebApplicationFactory : MyWebApplicationFactory
{
    /// <summary>The server's "today" (UTC); activity dates in these tests lie before it.</summary>
    public static readonly DateOnly Today = new(2025, 6, 30);

    /// <summary>The type name of the DataLoader of every batch executed by this host.</summary>
    public ConcurrentQueue<string> Batches { get; } = new();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.ConfigureServices(services =>
        {
            services.RemoveAll<TimeProvider>();
            services.AddSingleton<TimeProvider>(
                new FixedTimeProvider(new DateTimeOffset(Today.ToDateTime(new TimeOnly(12, 0)), TimeSpan.Zero)));
            services.AddGraphQLServer().AddDiagnosticEventListener(_ => new BatchRecorder(Batches));
        });
    }
}

/// <summary>A clock that always returns the same instant.</summary>
public sealed class FixedTimeProvider(DateTimeOffset utcNow) : TimeProvider
{
    /// <summary>The instant the clock stands at until a test moves it.</summary>
    public DateTimeOffset Now { get; set; } = utcNow;

    public override DateTimeOffset GetUtcNow() => Now;
}

/// <summary>Records the DataLoader type of each executed batch.</summary>
public sealed class BatchRecorder(ConcurrentQueue<string> batches) : DataLoaderDiagnosticEventListener
{
    public override IDisposable ExecuteBatch<TKey>(IDataLoader dataLoader, IReadOnlyList<TKey> keys)
    {
        batches.Enqueue(dataLoader.GetType().Name);
        return EmptyScope;
    }
}
