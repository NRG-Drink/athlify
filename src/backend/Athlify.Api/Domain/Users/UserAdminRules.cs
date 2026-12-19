using Athlify.Api.Domain.Common;
using Athlify.Model.Users;

namespace Athlify.Api.Domain.Users;

/// <summary>Invariants of user management that do not depend on the database.</summary>
public sealed class UserAdminRules
{
    public void CheckDelete(int callerId, int targetId)
    {
        if (targetId == callerId)
        {
            throw DomainGraphQLException.CannotDeleteSelf();
        }
    }

    public void CheckRoleChange(int callerId, User target, UserRole newRole, int adminCount)
    {
        if (newRole == target.Role)
        {
            return;
        }

        if (target.Id == callerId)
        {
            throw DomainGraphQLException.CannotChangeOwnRole();
        }

        if (target.Role == UserRole.Admin && adminCount <= 1)
        {
            throw DomainGraphQLException.LastAdmin();
        }
    }
}
