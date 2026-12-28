namespace Athlify.Api.Hosting;

public static class SearchEngineBlockingExtensions
{
    /// <summary>The value of the <c>X-Robots-Tag</c> header on every response.</summary>
    public const string RobotsTagValue = "noindex, nofollow, noarchive";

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
}
