using Athlify.AppHost;

internal class Program
{
    /// <summary>Fixed so the dev container can forward it to the host.</summary>
    private const int PostgresHostPort = 5094;

    /// <summary>Fixed so the dev container can forward it to the host.</summary>
    private const int PgWebHostPort = 5050;

    /// <summary>Vite's own preview port, so the built app and its service worker have their own origin.</summary>
    private const int FrontendPreviewPort = 4173;

    private static readonly string _frontendDir = Path.Combine("..", "..", "frontend", "athlify");

    private static readonly string _apiProject = Path.Combine("..", "Athlify.Api", "Athlify.Api.csproj");

    private static void Main(string[] args)
    {
        if (!File.Exists(Path.Combine(_frontendDir, "package.json")))
        {
            throw new FileNotFoundException($"Could not find package.json at {_frontendDir}. Make sure the frontend directory is correct.");
        }

        var builder = DistributedApplication.CreateBuilder(args);

        var postgres = builder
            .AddPostgres("postgres-container")
            .WithDataVolume("athlify-postgres-data")
            .WithHostPort(PostgresHostPort)
            .WithPgWeb(pgweb => pgweb.WithHostPort(PgWebHostPort))
            .AddDatabase("postgres-db");

        var launchProfile = args.IndexOf("--api-lp") switch
        {
            -1 => "http",
            var i => args.ElementAtOrDefault(i + 1) ?? "http"
        };
        var api = builder
            .AddDotnetProject("cs-api", _apiProject, options => options.LaunchProfileName = launchProfile)
            .WithExternalHttpEndpoints()
            .WithReference(postgres)
            .WaitFor(postgres);

        var shouldStartFrontend = !args.Any(e => e.Contains("--no-frontend", StringComparison.OrdinalIgnoreCase));
        if (shouldStartFrontend)
        {
            var shouldOpenFrontendInBrowser = !args.Any(e => e.Contains("--disable-open-frontend", StringComparison.OrdinalIgnoreCase));
            var frontendUsesHttps = new FrontendDevCertificate(Path.Combine(_frontendDir, ".certs")).EnsureExported();
            var webfrontend = builder
                .OpenInBrowserAfterCreated("react-frontend", shouldOpenFrontendInBrowser)
                .AddViteApp("react-frontend", _frontendDir, runScriptName: "dev:relay")
                .WithEndpoint("http", endpoint =>
                {
                    endpoint.Port = frontendUsesHttps ? 7096 : 5096;
                    endpoint.UriScheme = frontendUsesHttps ? "https" : "http";
                })
                .WithReference(api);

            builder
                .AddViteApp("react-preview", _frontendDir, runScriptName: "preview:built")
                .WithNpm(install: false)
                .WithEndpoint("http", endpoint =>
                {
                    endpoint.Port = FrontendPreviewPort;
                    endpoint.UriScheme = frontendUsesHttps ? "https" : "http";
                })
                .WithReference(api)
                .WithExplicitStart();
        }

        builder.Build().Run();
    }
}
