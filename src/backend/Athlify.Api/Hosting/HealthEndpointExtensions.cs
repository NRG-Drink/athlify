using Athlify.Api.Database;
using Athlify.Model.Database;

namespace Athlify.Api.Hosting;

public static class HealthEndpointExtensions
{
    public static WebApplication MapHealthEndpoints(this WebApplication app)
    {
        app.MapGet("/health/live", () => Results.Ok(new { status = "healthy" }));
        app.MapGet("/health/ready", CheckReadinessAsync);
        return app;
    }

    private static async Task<IResult> CheckReadinessAsync(
        AthlifyDbContext db,
        DatabaseSchema schema,
        ILogger<DatabaseSchema> logger,
        CancellationToken cancellationToken)
    {
        try
        {
            return await db.Database.CanConnectAsync(cancellationToken)
                && await schema.IsUpToDateAsync(db, cancellationToken)
                ? Results.Ok(new { status = "ready" })
                : Results.StatusCode(StatusCodes.Status503ServiceUnavailable);
        }
        catch (Exception exception) when (!cancellationToken.IsCancellationRequested)
        {
            logger.LogWarning(exception, "Readiness check could not read the database.");
            return Results.StatusCode(StatusCodes.Status503ServiceUnavailable);
        }
    }
}
