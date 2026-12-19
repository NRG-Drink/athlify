using Athlify.Model.Users;

namespace Athlify.Api.Domain.Users;

/// <summary>Log messages of password changes and user administration.</summary>
public static partial class UserLog
{
    [LoggerMessage(EventId = 2001, Level = LogLevel.Information, Message = "User {UserId} changed their password; their sessions are revoked.")]
    public static partial void PasswordChanged(this ILogger logger, int userId);

    [LoggerMessage(EventId = 2002, Level = LogLevel.Information, Message = "Administrator {AdminId} created user {TargetUserId} with role {Role}.")]
    public static partial void UserCreated(this ILogger logger, int adminId, int targetUserId, UserRole role);

    [LoggerMessage(EventId = 2003, Level = LogLevel.Information, Message = "Administrator {AdminId} deleted user {TargetUserId}.")]
    public static partial void UserDeleted(this ILogger logger, int adminId, int targetUserId);

    [LoggerMessage(EventId = 2004, Level = LogLevel.Information, Message = "Administrator {AdminId} reset the password of user {TargetUserId}; their sessions are revoked.")]
    public static partial void PasswordReset(this ILogger logger, int adminId, int targetUserId);

    [LoggerMessage(EventId = 2005, Level = LogLevel.Information, Message = "Administrator {AdminId} changed the role of user {TargetUserId} from {OldRole} to {NewRole}; their sessions are revoked.")]
    public static partial void RoleChanged(this ILogger logger, int adminId, int targetUserId, UserRole oldRole, UserRole newRole);
}
