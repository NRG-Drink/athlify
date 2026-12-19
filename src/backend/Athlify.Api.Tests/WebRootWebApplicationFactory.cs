using Microsoft.AspNetCore.Hosting;

namespace Athlify.Api.Tests;

/// <summary>Production host that serves a temporary web root, as the Docker image serves the built SPA.</summary>
public class WebRootWebApplicationFactory : ProductionWebApplicationFactory
{
    private const string RobotsTxt = "User-agent: *\nDisallow: /\n";
    private const string IndexHtml = "<!doctype html><html><body><div id=\"root\"></div></body></html>";

    private static readonly string WebRoot = CreateWebRoot();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseWebRoot(WebRoot);
        base.ConfigureWebHost(builder);
    }

    private static string CreateWebRoot()
    {
        var webRoot = Path.Combine(Path.GetTempPath(), $"athlify-wwwroot-{Guid.NewGuid()}");
        Directory.CreateDirectory(webRoot);
        File.WriteAllText(Path.Combine(webRoot, "index.html"), IndexHtml);
        File.WriteAllText(Path.Combine(webRoot, "robots.txt"), RobotsTxt);
        return webRoot;
    }
}
