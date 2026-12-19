using Athlify.Model.Database;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Auth;

/// <summary>Rehashes an outdated password hash after a successful sign-in.</summary>
public sealed class PasswordUpgrade(IHashService hashService, ILogger<PasswordUpgrade> logger)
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
