namespace Athlify.Api.Domain.Auth;

public static class SetupExtensions
{
    public static IServiceCollection AddSetup(this IServiceCollection services) =>
        services
            .AddSingleton<SetupState>()
            .AddSingleton<FirstAdminCreator>();

    public static IEndpointRouteBuilder MapSetupEndpoints(this IEndpointRouteBuilder builder)
    {
        var setup = new EndpointSetup();
        builder.MapGet("/setup/status", setup.HandleStatus).AllowAnonymous();
        builder.MapPost("/setup", setup.HandleSetup).AllowAnonymous();
        return builder;
    }
}
