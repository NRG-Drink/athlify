namespace Athlify.Api.Domain.Images;

public static class ImageServiceExtensions
{
    public static IServiceCollection AddImages(this IServiceCollection services)
    {
        services
            .AddOptions<VehiclePhotoOptions>()
            .BindConfiguration(VehiclePhotoOptions.SectionName)
            .Validate(options => options.IsValid(), "VehiclePhotos: MaxFileSizeBytes must be greater than 0.")
            .ValidateOnStart();

        return services
            .AddSingleton<ImageUploadReader>()
            .AddSingleton<BikePhotoEndpoints>()
            .AddSingleton<GadgetPhotoEndpoints>();
    }

    public static IEndpointRouteBuilder MapImageEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var bikePhotos = endpoints.ServiceProvider.GetRequiredService<BikePhotoEndpoints>();
        var gadgetPhotos = endpoints.ServiceProvider.GetRequiredService<GadgetPhotoEndpoints>();
        var group = endpoints.MapGroup("/api").RequireAuthorization();
        group.MapGet("/bikes/{uid:guid}/photo", bikePhotos.GetAsync);
        group.MapPut("/bikes/{uid:guid}/photo", bikePhotos.PutAsync);
        group.MapDelete("/bikes/{uid:guid}/photo", bikePhotos.DeleteAsync);
        group.MapGet("/gadgets/{uid:guid}/photo", gadgetPhotos.GetAsync);
        group.MapPut("/gadgets/{uid:guid}/photo", gadgetPhotos.PutAsync);
        group.MapDelete("/gadgets/{uid:guid}/photo", gadgetPhotos.DeleteAsync);
        return endpoints;
    }
}
