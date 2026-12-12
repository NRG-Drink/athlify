using Microsoft.EntityFrameworkCore;
using Athlify.Model.Database;
using Athlify.Model.Users;

namespace Athlify.Api.Domain.Users;

[QueryType]
public sealed partial class UserQuery
{
    public async Task<User> GetMe(
        ICurrentUser currentUser,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var userId = currentUser.UserId;
        return await db.Users.SingleAsync(u => u.Id == userId, cancellationToken);
    }
}
