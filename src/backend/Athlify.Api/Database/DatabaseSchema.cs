using Microsoft.EntityFrameworkCore;
using Athlify.Model.Database;

namespace Athlify.Api.Database;

/// <summary>Whether the database schema matches the application's migrations.</summary>
public sealed class DatabaseSchema(ILogger<DatabaseSchema> logger)
{
    /// <summary>Kept once true, because migrations are only ever added by a new application version.</summary>
    private volatile bool _upToDate;

    public async Task ReportPendingMigrationsAsync(AthlifyDbContext db, CancellationToken cancellationToken)
    {
        try
        {
            var pending = await ListPendingMigrationsAsync(db, cancellationToken);
            if (pending.Count > 0)
            {
                logger.LogError(
                    "The database schema is not up to date, so the application is not ready. Set Database:AutoMigrate " +
                    "(environment variable Database__AutoMigrate) to true or apply the pending migrations: {Migrations}",
                    string.Join(", ", pending));
            }
        }
        catch (Exception exception) when (!cancellationToken.IsCancellationRequested)
        {
            logger.LogWarning(exception, "The database schema could not be checked at startup.");
        }
    }

    public async Task<bool> IsUpToDateAsync(AthlifyDbContext db, CancellationToken cancellationToken)
    {
        if (!_upToDate)
        {
            _upToDate = (await ListPendingMigrationsAsync(db, cancellationToken)).Count == 0;
        }

        return _upToDate;
    }

    private static async Task<IReadOnlyList<string>> ListPendingMigrationsAsync(
        AthlifyDbContext db,
        CancellationToken cancellationToken) =>
        db.Database.IsRelational()
            ? [.. await db.Database.GetPendingMigrationsAsync(cancellationToken)]
            : [];
}
