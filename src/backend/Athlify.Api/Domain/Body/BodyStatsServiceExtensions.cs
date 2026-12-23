namespace Athlify.Api.Domain.Body;

public static class BodyStatsServiceExtensions
{
    public static IServiceCollection AddBodyStats(this IServiceCollection services)
        => services
            .AddSingleton<BodyStatsValidation>()
            .AddScoped<BodyStatsNode>()
            .AddScoped<BodyStatsMutation>()
            .AddScoped<BodyStatsQuery>();
}
