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
            .AddAthlifyResponseCompression()
            .AddDomainServices();

        var app = builder.Build();
        app.UseAthlifyResponseCompression();
        app.UseErrorHandling();
        app.UseSearchEngineBlocking();
        app.MapDomainEndpoints();
        await app.InitializeDatabaseAsync();
        app.UseFrontendDevCors();
        app.MapHealthEndpoints();
        app.UseFrontendFiles();
        app.MapAthlifyGraphQL();
        app.MapSpaFallback();

        app.RunWithGraphQLCommands(args);
    }
}
