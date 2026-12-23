namespace Athlify.Api.Hosting;

public static class FrontendDevCorsExtensions
{
    /// <summary>Lets the local Vite dev server call the API; other environments are same-origin.</summary>
    private const string PolicyName = "FrontendDev";

    public static IServiceCollection AddFrontendDevCors(this IServiceCollection services)
        => services.AddCors(options => options.AddPolicy(PolicyName, policy => policy
            .AllowAnyOrigin()
            .AllowAnyHeader()
            .AllowAnyMethod()));

    public static WebApplication UseFrontendDevCors(this WebApplication app)
    {
        if (app.Environment.IsDevelopment())
        {
            app.UseCors(PolicyName);
        }

        return app;
    }
}
