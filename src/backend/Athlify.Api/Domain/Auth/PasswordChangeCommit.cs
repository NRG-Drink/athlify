using System.Data;
using Microsoft.EntityFrameworkCore;
using Athlify.Model.Auth;
using Athlify.Model.Database;

namespace Athlify.Api.Domain.Auth;

/// <summary>
/// Saves a changed password and revokes the user's sessions in one transaction. The user row is written first, so a
/// login that is storing a session has either committed it, and it is revoked here, or waits and then sees the new hash.
/// Given a verified hash, it saves nothing unless that hash is still the stored one.
/// </summary>
public class PasswordChangeCommit(ITokenService tokenService)
{
    public Task<bool> TrySaveAndRevokeSessionsAsync(
        AthlifyDbContext db,
        int userId,
        string ip,
        string? verifiedHash = null,
        CancellationToken cancellationToken = default) =>
        db.Database.CreateExecutionStrategy().ExecuteAsync(async () =>
        {
            var isolation = verifiedHash is null ? IsolationLevel.ReadCommitted : IsolationLevel.Serializable;
            await using var transaction = await db.Database.BeginTransactionAsync(isolation, cancellationToken);
            if (verifiedHash is not null
                && !await db.Users.AnyAsync(u => u.Id == userId && u.PasswordHash == verifiedHash, cancellationToken))
            {
                return false;
            }

            await db.SaveChangesAsync(acceptAllChangesOnSuccess: false, cancellationToken);
            await tokenService.RevokeAllForUserAsync(
                userId, ip, RefreshToken.RevokeReason.PasswordChanged, cancellationToken);
            await db.SaveChangesAsync(acceptAllChangesOnSuccess: false, cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            db.ChangeTracker.AcceptAllChanges();
            return true;
        });
}
