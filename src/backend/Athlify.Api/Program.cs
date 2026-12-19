using Athlify.Api.Database;
using Athlify.Api.Domain;
using Athlify.Api.Domain.Common;
using Athlify.Api.Hosting;

public partial class Program
{
    private static async Task Main(string[] args)
    {
        var builder = WebApplication.CreateBuilder(args);
        builder.AddAthlifyDatabase();
        builder.Services
            .AddAthlifyGraphQL()
            .AddFrontendDevCors()
            .AddDomainServices();

        var app = builder.Build();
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
