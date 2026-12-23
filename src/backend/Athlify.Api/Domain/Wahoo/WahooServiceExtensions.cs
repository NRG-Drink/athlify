namespace Athlify.Api.Domain.Wahoo;

public static class WahooServiceExtensions
{
    /// <summary>Timeout of one call to the Wahoo API.</summary>
    private static readonly TimeSpan RequestTimeout = TimeSpan.FromSeconds(20);

    public static IServiceCollection AddWahoo(this IServiceCollection services)
    {
        services
            .AddOptions<WahooOptions>()
            .BindConfiguration(WahooOptions.SectionName);
        services
            .AddHttpClient<HttpWahooApi>(client =>
            {
                client.BaseAddress = new Uri(HttpWahooApi.BaseAddress);
                client.Timeout = RequestTimeout;
            })
            .RemoveAllLoggers();

        return services
            .AddSingleton<WahooSettings>()
            .AddSingleton<WahooTokenCipher>()
            .AddSingleton<WahooStateSigner>()
            .AddSingleton<WahooRefreshLocks>()
            .AddTransient<IWahooApi>(provider => provider.GetRequiredService<HttpWahooApi>())
            .AddSingleton<WahooImportPlanner>()
            .AddScoped<WahooConnections>()
            .AddScoped<WahooSync>()
            .AddScoped<WahooQuery>()
            .AddScoped<WahooMutation>();
    }
}
