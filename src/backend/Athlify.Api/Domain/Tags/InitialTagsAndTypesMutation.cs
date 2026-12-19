using Athlify.Api.Domain.Common;
using Athlify.Model.Database;
using Athlify.Model.Tags;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Tags;

[MutationType]
public sealed partial class InitialTagsAndTypesMutation(InitialTagsAndTypes initialTagsAndTypes, UserLists userLists)
{
    public async Task<bool> RestoreInitialTagsAndTypes(
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var user = await db.Users.FirstOrDefaultAsync(cancellationToken) ?? throw DomainErrors.NotAuthenticated();
        await initialTagsAndTypes.AddMissingAsync(db, user.Id, user.Language, cancellationToken);
        await userLists.SaveAsync(db, cancellationToken);
        return true;
    }
}
