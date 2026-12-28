using Microsoft.Net.Http.Headers;

namespace Athlify.Api.Hosting;

public static class FrontendFilesExtensions
{
    /// <summary>Extension-less paths outside <c>/api</c> and <c>/graphql</c>.</summary>
    public const string SpaFallbackPattern = "{*path:regex(^(?!(api|graphql)(/|$))(.*/)?[^/.]*$)}";

    /// <summary>The <c>Cache-Control</c> value that makes a browser check for a newer file before using its copy.</summary>
    public const string RevalidateCacheControl = "no-cache";

    private const string SpaShellFileName = "index.html";

    /// <summary>Files that keep their name across releases; every other build file has a content hash in its name.</summary>
    private static readonly string[] UnversionedShellFileNames = [SpaShellFileName, "sw.js", "manifest.webmanifest"];

    public static WebApplication UseFrontendFiles(this WebApplication app)
    {
        app.UseDefaultFiles();
        app.UseStaticFiles(CreateStaticFileOptions());
        return app;
    }

    public static WebApplication MapSpaFallback(this WebApplication app)
    {
        app.MapFallbackToFile(SpaFallbackPattern, SpaShellFileName, CreateStaticFileOptions());
        return app;
    }

    private static StaticFileOptions CreateStaticFileOptions()
        => new()
        {
            OnPrepareResponse = response =>
            {
                if (UnversionedShellFileNames.Contains(response.File.Name))
                    response.Context.Response.Headers[HeaderNames.CacheControl] = RevalidateCacheControl;
            },
        };
}
