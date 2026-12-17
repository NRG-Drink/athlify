namespace Athlify.Api.Domain.Wahoo;

public static class WahooServiceExtensions
{
    public static WebApplicationBuilder AddWahoo(this WebApplicationBuilder builder)
    {
        builder.Services.Configure<WahooOptions>(builder.Configuration.GetSection(WahooOptions.SectionName));
        builder.Services
            .AddHttpClient<HttpWahooApi>(client =>
            {
                client.BaseAddress = new Uri(HttpWahooApi.BaseAddress);
                client.Timeout = TimeSpan.FromSeconds(20);
            })
            .RemoveAllLoggers();
        builder.Services
            .AddSingleton<WahooSettings>()
            .AddSingleton<WahooTokenCipher>()
            .AddSingleton<WahooStateSigner>()
            .AddSingleton<WahooRefreshLocks>()
            .AddTransient<IWahooApi>(services => services.GetRequiredService<HttpWahooApi>())
            .AddSingleton<WahooImportPlanner>()
            .AddScoped<WahooConnections>()
            .AddScoped<WahooSync>()
            .AddScoped<WahooQuery>()
            .AddScoped<WahooMutation>();

        return builder;
    }
}
