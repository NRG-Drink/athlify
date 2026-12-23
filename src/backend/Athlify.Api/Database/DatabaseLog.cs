namespace Athlify.Api.Database;

/// <summary>Log messages of the database checks.</summary>
public static partial class DatabaseLog
{
    [LoggerMessage(EventId = 5001, Level = LogLevel.Error, Message = "The database schema is not up to date, so the application is not ready. Set Database:AutoMigrate (environment variable Database__AutoMigrate) to true or apply the pending migrations: {Migrations}")]
    public static partial void MigrationsPending(this ILogger logger, string migrations);

    [LoggerMessage(EventId = 5002, Level = LogLevel.Warning, Message = "The database schema could not be checked at startup.")]
    public static partial void SchemaCheckFailed(this ILogger logger, Exception exception);

    [LoggerMessage(EventId = 5003, Level = LogLevel.Warning, Message = "Readiness check could not read the database.")]
    public static partial void ReadinessCheckFailed(this ILogger logger, Exception exception);
}
