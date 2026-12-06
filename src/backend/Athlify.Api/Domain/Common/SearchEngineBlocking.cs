namespace Athlify.Api.Domain.Common;

public static class SearchEngineBlocking
{
    /// <summary>The value of the <c>X-Robots-Tag</c> header on every response.</summary>
    public const string RobotsTagValue = "noindex, nofollow, noarchive";

    /// <summary>
    /// Matches extension-less paths outside <c>/api</c> and <c>/graphql</c>: only those receive the SPA shell.
    /// </summary>
    public const string SpaFallbackPattern = "{*path:regex(^(?!(api|graphql)(/|$))(.*/)?[^/.]*$)}";

    /// <summary>
    /// Marks every response, including errors, 401s and static files, as not to be indexed or archived.
    /// Register it before any middleware that can short-circuit.
    /// </summary>
    public static WebApplication UseSearchEngineBlocking(this WebApplication app)
    {
        app.Use((context, next) =>
        {
            context.Response.OnStarting(() =>
            {
                context.Response.Headers["X-Robots-Tag"] = RobotsTagValue;
                return Task.CompletedTask;
            });
            return next(context);
        });

        return app;
    }

    /// <summary>Serves <c>index.html</c> for extension-less paths; missing files and unknown API paths stay 404.</summary>
    public static WebApplication MapSpaFallback(this WebApplication app)
    {
        app.MapFallbackToFile(SpaFallbackPattern, "index.html");
        return app;
    }
}
