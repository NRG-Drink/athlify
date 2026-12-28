using Microsoft.AspNetCore.Hosting;

namespace Athlify.Api.Tests.Hosting;

/// <summary>Production host that serves a temporary web root.</summary>
public class WebRootWebApplicationFactory : ProductionWebApplicationFactory
{
    private const string RobotsTxt = "User-agent: *\nDisallow: /\n";
    private const string IndexHtml = "<!doctype html><html><body><div id=\"root\"></div></body></html>";

    private const string ServiceWorker = "self.skipWaiting();";
    private const string Manifest = "{\"name\":\"Athlify\"}";
    private const string HashedScript = "export {};";

    private static readonly string WebRoot = CreateWebRoot();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseWebRoot(WebRoot);
        base.ConfigureWebHost(builder);
    }

    private static string CreateWebRoot()
    {
        var webRoot = Path.Combine(Path.GetTempPath(), $"athlify-wwwroot-{Guid.NewGuid()}");
        Directory.CreateDirectory(Path.Combine(webRoot, "assets"));
        File.WriteAllText(Path.Combine(webRoot, "sw.js"), ServiceWorker);
        File.WriteAllText(Path.Combine(webRoot, "manifest.webmanifest"), Manifest);
        File.WriteAllText(Path.Combine(webRoot, "assets", "index-abc123.js"), HashedScript);
        File.WriteAllText(Path.Combine(webRoot, "index.html"), IndexHtml);
        File.WriteAllText(Path.Combine(webRoot, "robots.txt"), RobotsTxt);
        return webRoot;
    }
}
