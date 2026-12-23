namespace Athlify.Api.Domain.Wahoo;

/// <summary>Log messages of the Wahoo integration.</summary>
public static partial class WahooLog
{
    [LoggerMessage(EventId = 3001, Level = LogLevel.Warning, Message = "Wahoo request failed while {Action} for user {UserId}: {Failure}.")]
    public static partial void RequestFailed(this ILogger logger, Exception? exception, string action, int userId, WahooFailure failure);

    public static void RequestFailed(this ILogger logger, WahooApiException exception, string action, int userId)
        => logger.RequestFailed(
            exception.Failure == WahooFailure.Unavailable ? exception.InnerException : null,
            action,
            userId,
            exception.Failure);
}
