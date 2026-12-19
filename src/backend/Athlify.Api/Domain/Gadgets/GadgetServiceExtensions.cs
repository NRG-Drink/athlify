namespace Athlify.Api.Domain.Gadgets;

public static class GadgetServiceExtensions
{
    public static IServiceCollection AddGadgets(this IServiceCollection services)
        => services
            .AddScoped<GadgetNode>()
            .AddScoped<GadgetQuery>()
            .AddScoped<GadgetCrud>()
            .AddScoped<GadgetMutation>()
            .AddSingleton<GadgetPhotoEndpoints>();

    public static IEndpointRouteBuilder MapGadgetPhotoEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var photos = endpoints.ServiceProvider.GetRequiredService<GadgetPhotoEndpoints>();
        var group = endpoints.MapGroup("/api").RequireAuthorization();
        group.MapGet("/gadgets/{uid:guid}/photo", photos.GetAsync);
        group.MapPut("/gadgets/{uid:guid}/photo", photos.PutAsync);
        group.MapDelete("/gadgets/{uid:guid}/photo", photos.DeleteAsync);
        return endpoints;
    }
}
