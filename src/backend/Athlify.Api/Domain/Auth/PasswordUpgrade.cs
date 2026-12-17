using Athlify.Api.Domain.Users;
using Microsoft.EntityFrameworkCore;
using Athlify.Model.Database;
using Athlify.Model.Users;

namespace Athlify.Api.Domain.Auth;

/// <summary>
/// Stores an outdated password hash again in the current format, once the password is known to be right.
/// Returns the new hash, or nothing when the stored value was left as it was.
/// </summary>
public class PasswordUpgrade(IHashService hashService, ILogger<PasswordUpgrade> logger)
{
    public async Task<string?> TryUpgradeAsync(
        AthlifyDbContext db,
        User user,
        string password,
        CancellationToken cancellationToken = default)
    {
        try
        {
            var verifiedHash = user.PasswordHash;
            var upgradedHash = hashService.HashPassword(password);
            var now = DateTime.UtcNow;

            var upgradedUsers = await db.Users
                .IgnoreQueryFilters([AthlifyDbContext.OwnerFilter])
                .Where(u => u.Id == user.Id && u.PasswordHash == verifiedHash)
                .ExecuteUpdateAsync(
                    setters => setters
                        .SetProperty(u => u.PasswordHash, upgradedHash)
                        .SetProperty(u => u.ModifiedAt, now),
                    cancellationToken);
            return upgradedUsers == 1 ? upgradedHash : null;
        }
        catch (Exception exception)
        {
            logger.LogWarning(exception, "Could not upgrade the password hash of user {UserId}.", user.Id);
            return null;
        }
    }
}
