using Athlify.Api.Domain.Common;
using Athlify.Model.Database;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Users;

/// <summary>Reads other users, bypassing the owner filter (ADR-009); roles come from the database.</summary>
public sealed class AdminUsers
{
    public IQueryable<User> All(AthlifyDbContext db)
        => db.Users.IgnoreQueryFilters([AthlifyDbContext.OwnerFilter]);

    public async Task<User> RequireAdminAsync(
        ICurrentUser currentUser,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var callerId = currentUser.UserId ?? throw DomainGraphQLException.NotAuthenticated();
        var caller = await db.Users.FirstOrDefaultAsync(u => u.Id == callerId, cancellationToken)
            ?? throw DomainGraphQLException.NotAuthenticated();
        return caller.Role == UserRole.Admin ? caller : throw DomainGraphQLException.Forbidden();
    }
}
