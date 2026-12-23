namespace Athlify.Api.Domain.Bikes;

public static class BikeServiceExtensions
{
    public static IServiceCollection AddBikes(this IServiceCollection services)
        => services
            .AddScoped<BikeNode>()
            .AddScoped<BikeQuery>()
            .AddScoped<BikeCrud>()
            .AddScoped<BikeMutation>();

}
