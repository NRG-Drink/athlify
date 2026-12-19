namespace Athlify.Api.Domain.Bikes;

public static class BikeServiceExtensions
{
    public static IServiceCollection AddBikes(this IServiceCollection services)
        => services
            .AddScoped<BikeNode>()
            .AddScoped<BikeQuery>()
            .AddScoped<BikeCrud>()
            .AddScoped<BikeMutation>()
            .AddSingleton<BikePhotoEndpoints>();

    public static IEndpointRouteBuilder MapBikePhotoEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var photos = endpoints.ServiceProvider.GetRequiredService<BikePhotoEndpoints>();
        var group = endpoints.MapGroup("/api").RequireAuthorization();
        group.MapGet("/bikes/{uid:guid}/photo", photos.GetAsync);
        group.MapPut("/bikes/{uid:guid}/photo", photos.PutAsync);
        group.MapDelete("/bikes/{uid:guid}/photo", photos.DeleteAsync);
        return endpoints;
    }
}
