using Athlify.Api.Domain.Auth;
using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.Wahoo;
using Athlify.Model.Auth;
using Athlify.Model.Database;
using Athlify.Model.Users;
using HotChocolate.Authorization;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using System.Data;

namespace Athlify.Api.Domain.Users;

[MutationType]
public sealed partial class UserAdminMutation(
    AdminUsers adminUsers,
    UserAdminRules userAdminRules,
    UserAdminValidation userAdminValidation,
    UserDataDeletion userDataDeletion,
    NewUserSetup newUserSetup,
    ILogger<UserAdminMutation> logger)
{
    [Authorize(Roles = [nameof(UserRole.Admin)])]
    public async Task<User> CreateUser(
        CreateUserInput input,
        ICurrentUser currentUser,
        AthlifyDbContext db,
        IHashService hashService,
        CancellationToken cancellationToken)
    {
        var admin = await adminUsers.RequireAdminAsync(currentUser, db, cancellationToken);
        userAdminValidation.ThrowIfInvalid(input);

        var username = input.Username.Trim();
        if (await UsernameTakenAsync(db, username, cancellationToken))
        {
            throw DomainGraphQLException.UsernameTaken();
        }

        var user = new User
        {
            Username = username,
            FirstName = input.FirstName.Trim(),
            LastName = input.LastName.Trim(),
            Language = input.Language ?? Language.De,
            Role = input.Role ?? UserRole.User,
            PasswordHash = hashService.HashPassword(input.Password),
        };

        try
        {
            await newUserSetup.SaveNewUserAsync(db, user, cancellationToken);
        }
        catch (DbUpdateException)
        {
            db.ChangeTracker.Clear();
            if (await UsernameTakenAsync(db, username, cancellationToken))
            {
                throw DomainGraphQLException.UsernameTaken();
            }

            throw;
        }

        logger.UserCreated(admin.Id, user.Id, user.Role);
        return user;
    }

    [Authorize(Roles = [nameof(UserRole.Admin)])]
    public async Task<User> UpdateUser(
        [ID<User>] int id,
        UpdateUserInput input,
        ICurrentUser currentUser,
        AthlifyDbContext db,
        TokenService tokenService,
        IpService ipService,
        IHttpContextAccessor httpContextAccessor,
        CancellationToken cancellationToken)
    {
        var clientIp = ipService.GetIpAddress(httpContextAccessor.HttpContext);
        (int AdminId, UserRole OldRole)? roleChange = null;

        var updated = await InSerializableTransactionAsync(db, async () =>
        {
            roleChange = null;
            var caller = await adminUsers.RequireAdminAsync(currentUser, db, cancellationToken);
            userAdminValidation.ThrowIfInvalid(input);
            var target = await FindAsync(db, id, cancellationToken);

            if (input.Role is { } newRole && newRole != target.Role)
            {
                roleChange = (caller.Id, target.Role);
                var adminCount = await adminUsers.All(db).CountAsync(u => u.Role == UserRole.Admin, cancellationToken);
                userAdminRules.CheckRoleChange(caller.Id, target, newRole, adminCount);
                target.Role = newRole;
                await LockUserRowAsync(db, target, cancellationToken);
                await tokenService.RevokeAllForUserAsync(
                    target.Id, clientIp, RefreshToken.RevokeReason.RoleChanged, cancellationToken);
            }

            target.FirstName = input.FirstName?.Trim() ?? target.FirstName;
            target.LastName = input.LastName?.Trim() ?? target.LastName;
            if (input.Language is { } language)
            {
                target.Language = language;
            }

            await db.SaveChangesAsync(cancellationToken);
            return target;
        }, cancellationToken);

        if (roleChange is { } change)
        {
            logger.RoleChanged(change.AdminId, updated.Id, change.OldRole, updated.Role);
        }

        return updated;
    }

    [Authorize(Roles = [nameof(UserRole.Admin)])]
    public async Task<User> ResetUserPassword(
        [ID<User>] int id,
        ResetUserPasswordInput input,
        ICurrentUser currentUser,
        AthlifyDbContext db,
        IHashService hashService,
        PasswordChangeCommit passwordChangeCommit,
        IpService ipService,
        IHttpContextAccessor httpContextAccessor,
        CancellationToken cancellationToken)
    {
        var admin = await adminUsers.RequireAdminAsync(currentUser, db, cancellationToken);
        userAdminValidation.ThrowIfInvalid(input);

        var target = await FindAsync(db, id, cancellationToken);
        target.PasswordHash = hashService.HashPassword(input.NewPassword);

        await passwordChangeCommit.TrySaveAndRevokeSessionsAsync(
            db, target.Id, ipService.GetIpAddress(httpContextAccessor.HttpContext), cancellationToken: cancellationToken);
        logger.PasswordReset(admin.Id, target.Id);
        return target;
    }

    [ID<User>]
    [Authorize(Roles = [nameof(UserRole.Admin)])]
    public async Task<int> DeleteUser(
        [ID<User>] int id,
        ICurrentUser currentUser,
        AthlifyDbContext db,
        WahooConnections wahooConnections,
        CancellationToken cancellationToken)
    {
        var admin = await adminUsers.RequireAdminAsync(currentUser, db, cancellationToken);
        userAdminRules.CheckDelete(admin.Id, id);
        await wahooConnections.TryDeauthorizeAsync(db, id, cancellationToken);

        var deletedId = await InSerializableTransactionAsync(db, async () =>
        {
            var caller = await adminUsers.RequireAdminAsync(currentUser, db, cancellationToken);
            userAdminRules.CheckDelete(caller.Id, id);
            var target = await FindAsync(db, id, cancellationToken);

            await LockUserRowAsync(db, target, cancellationToken);
            await userDataDeletion.RemoveAsync(db, target, cancellationToken);
            await db.SaveChangesAsync(cancellationToken);
            return id;
        }, cancellationToken);

        logger.UserDeleted(admin.Id, deletedId);
        return deletedId;
    }

    private static Task LockUserRowAsync(AthlifyDbContext db, User user, CancellationToken cancellationToken)
    {
        db.Entry(user).Property(u => u.ModifiedAt).IsModified = true;
        return db.SaveChangesAsync(cancellationToken);
    }

    private const int MaxSerializationAttempts = 3;

    private static Task<T> InSerializableTransactionAsync<T>(
        AthlifyDbContext db,
        Func<Task<T>> work,
        CancellationToken cancellationToken)
        => db.Database.CreateExecutionStrategy().ExecuteAsync(async () =>
        {
            for (var attempt = 1; ; attempt++)
            {
                db.ChangeTracker.Clear();
                try
                {
                    await using var transaction =
                        await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, cancellationToken);
                    var result = await work();
                    await transaction.CommitAsync(cancellationToken);
                    return result;
                }
                catch (Exception exception) when (attempt < MaxSerializationAttempts && IsSerializationFailure(exception))
                {
                }
            }
        });

    private static bool IsSerializationFailure(Exception exception)
        => (exception as PostgresException ?? exception.InnerException as PostgresException)?.SqlState
            == PostgresErrorCodes.SerializationFailure;

    private Task<bool> UsernameTakenAsync(AthlifyDbContext db, string username, CancellationToken cancellationToken)
        => adminUsers.All(db).AnyAsync(u => u.Username == username, cancellationToken);

    private async Task<User> FindAsync(AthlifyDbContext db, int id, CancellationToken cancellationToken)
        => await adminUsers.All(db).FirstOrDefaultAsync(u => u.Id == id, cancellationToken)
            ?? throw DomainGraphQLException.Validation("The user was not found.");
}
