using Athlify.Api.Database;
using Athlify.Api.Domain;
using Athlify.Api.Hosting;

public partial class Program
{
    private static async Task Main(string[] args)
    {
        var builder = WebApplication.CreateBuilder(args);
        builder.AddAthlifyTelemetry();
        builder.AddAthlifyDatabase();
        builder.Services
            .AddErrorHandling()
            .AddAthlifyGraphQL(builder.Configuration)
            .AddFrontendDevCors()
            .AddDomainServices();

        var app = builder.Build();
        app.UseErrorHandling();
        app.UseSearchEngineBlocking();
        app.MapDomainEndpoints();
        await app.InitializeDatabaseAsync();
        app.UseFrontendDevCors();
        app.MapHealthEndpoints();
        app.UseDefaultFiles();
        app.UseStaticFiles();
        app.MapAthlifyGraphQL();
        app.MapSpaFallback();

        app.RunWithGraphQLCommands(args);
    }
}
