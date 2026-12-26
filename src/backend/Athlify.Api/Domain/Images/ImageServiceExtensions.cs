using Athlify.Api.Domain.Auth;
using Microsoft.AspNetCore.Authorization;

namespace Athlify.Api.Domain.Images;

public static class ImageServiceExtensions
{
    public static IServiceCollection AddImages(this IServiceCollection services)
    {
        services
            .AddOptions<ImageOptions>()
            .BindConfiguration(ImageOptions.SectionName)
            .Validate(options => options.IsValid(), "Images: MaxFileSizeBytes must be greater than 0.")
            .ValidateOnStart();

        return services
            .AddSingleton<ImageUploadReader>()
            .AddSingleton<ImageProcessor>()
            .AddSingleton<ImageStore>()
            .AddSingleton<ImageEndpoints>();
    }

    public static IEndpointRouteBuilder MapImageEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var images = endpoints.ServiceProvider.GetRequiredService<ImageEndpoints>();
        endpoints.MapGet("/api/images/{imageId:guid}", images.GetAsync)
            .RequireAuthorization(new AuthorizeAttribute { AuthenticationSchemes = CookieService.ImageScheme });
        var group = endpoints.MapGroup("/api").RequireAuthorization();
        group.MapPut("/bikes/{uid:guid}/photo", images.PutBikeAsync);
        group.MapDelete("/bikes/{uid:guid}/photo", images.DeleteBikeAsync);
        group.MapPut("/gadgets/{uid:guid}/photo", images.PutGadgetAsync);
        group.MapDelete("/gadgets/{uid:guid}/photo", images.DeleteGadgetAsync);
        group.MapPut("/users/me/avatar", images.PutAvatarAsync);
        group.MapDelete("/users/me/avatar", images.DeleteAvatarAsync);
        return endpoints;
    }
}
