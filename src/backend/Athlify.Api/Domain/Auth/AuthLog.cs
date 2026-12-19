namespace Athlify.Api.Domain.Auth;

/// <summary>Log messages of sign-in, sessions and the first-run setup.</summary>
public static partial class AuthLog
{
    [LoggerMessage(EventId = 1001, Level = LogLevel.Information, Message = "User {UserId} signed in.")]
    public static partial void SignedIn(this ILogger logger, int userId);

    [LoggerMessage(EventId = 1002, Level = LogLevel.Warning, Message = "Failed sign-in for user {UserId} from {ClientAddress}.")]
    public static partial void SignInFailed(this ILogger logger, int userId, string clientAddress);

    [LoggerMessage(EventId = 1003, Level = LogLevel.Warning, Message = "Failed sign-in for an unknown username from {ClientAddress}.")]
    public static partial void SignInFailedForUnknownUser(this ILogger logger, string clientAddress);

    [LoggerMessage(EventId = 1004, Level = LogLevel.Information, Message = "User {UserId} signed out; token family {FamilyId} revoked.")]
    public static partial void SignedOut(this ILogger logger, int userId, Guid familyId);

    [LoggerMessage(EventId = 1005, Level = LogLevel.Warning, Message = "Refresh token reuse detected for user {UserId}; revoking token family {FamilyId}.")]
    public static partial void RefreshTokenReused(this ILogger logger, int userId, Guid familyId);

    [LoggerMessage(EventId = 1006, Level = LogLevel.Warning, Message = "Too many failed sign-ins: the limit per {LimitKind} is reached for {ClientAddress} until {BlockedUntil:u}.")]
    public static partial void SignInLimitReached(this ILogger logger, string limitKind, string clientAddress, DateTimeOffset blockedUntil);

    [LoggerMessage(EventId = 1007, Level = LogLevel.Warning, Message = "Could not upgrade the password hash of user {UserId}.")]
    public static partial void PasswordUpgradeFailed(this ILogger logger, Exception exception, int userId);

    [LoggerMessage(EventId = 1008, Level = LogLevel.Information, Message = "First-run setup created the first Administrator {UserId}.")]
    public static partial void FirstAdminCreated(this ILogger logger, int userId);

    [LoggerMessage(EventId = 1009, Level = LogLevel.Warning, Message = "The setup state could not be read at startup.")]
    public static partial void SetupStateUnreadable(this ILogger logger, Exception exception);

    [LoggerMessage(EventId = 1010, Level = LogLevel.Warning, Message = "Athlify has no Administrator yet. Open the application and enter this setup token to create the first Administrator: {SetupToken} The token changes with every start and stops working once the setup is complete.")]
    public static partial void SetupTokenIssued(this ILogger logger, string? setupToken);
}
