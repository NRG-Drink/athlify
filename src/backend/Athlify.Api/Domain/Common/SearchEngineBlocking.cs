namespace Athlify.Api.Domain.Common;

public static class SearchEngineBlocking
{
    /// <summary>The value of the <c>X-Robots-Tag</c> header on every response.</summary>
    public const string RobotsTagValue = "noindex, nofollow, noarchive";

    /// <summary>
    /// Matches extension-less paths outside <c>/api</c> and <c>/graphql</c>: only those receive the SPA shell.
    /// </summary>
    public const string SpaFallbackPattern = "{*path:regex(^(?!(api|graphql)(/|$))(.*/)?[^/.]*$)}";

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

    public static WebApplication MapSpaFallback(this WebApplication app)
    {
        app.MapFallbackToFile(SpaFallbackPattern, "index.html");
        return app;
    }
}
