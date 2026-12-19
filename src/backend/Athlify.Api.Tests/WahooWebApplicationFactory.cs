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
            services.Configure<WahooOptions>(options => options.EncryptionKey = configured ? EncryptionKey : null);
            services.RemoveAll<IWahooApi>();
            services.AddSingleton<IWahooApi>(Wahoo);
            services.RemoveAll<TimeProvider>();
            services.AddSingleton<TimeProvider>(Clock);
        });
    }
}
