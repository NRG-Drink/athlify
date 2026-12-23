using Athlify.Api.Domain.Auth;
using Athlify.Model.Database;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Users;

/// <summary>Creates the development Administrator and the regular development user once.</summary>
public sealed class DevelopmentUserProvisioner(IHashService hashService, NewUserSetup newUserSetup)
{
    public async Task<int> EnsureAsync(
        AthlifyDbContext db,
        DevelopmentUserOptions options,
        CancellationToken cancellationToken = default)
    {
        var adminId = await EnsureAccountAsync(
            db,
            options.FirstName,
            options.LastName,
            options.Username,
            options.Password,
            UserRole.Admin,
            cancellationToken);
        await EnsureAccountAsync(
            db,
            options.RegularUser.FirstName,
            options.RegularUser.LastName,
            options.RegularUser.Username,
            options.RegularUser.Password,
            UserRole.User,
            cancellationToken);
        return adminId;
    }

    private async Task<int> EnsureAccountAsync(
        AthlifyDbContext db,
        string firstName,
        string lastName,
        string username,
        string password,
        UserRole role,
        CancellationToken cancellationToken)
    {
        var existing = await db.Users
            .IgnoreQueryFilters([AthlifyDbContext.OwnerFilter])
            .FirstOrDefaultAsync(u => u.Username == username, cancellationToken);
        if (existing is not null)
        {
            return existing.Id;
        }

        var user = new User
        {
            FirstName = firstName,
            LastName = lastName,
            Role = role,
            Language = Language.En,
            Username = username,
            PasswordHash = hashService.HashPassword(password),
        };
        await newUserSetup.SaveNewUserAsync(db, user, cancellationToken);
        return user.Id;
    }
}
