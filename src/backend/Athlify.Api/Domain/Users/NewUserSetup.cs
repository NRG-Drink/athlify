using Athlify.Api.Domain.SavedViews;
using Athlify.Model.Database;
using Athlify.Model.Tags;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Users;

/// <summary>Saves a new account together with the data every user starts with.</summary>
public sealed class NewUserSetup(InitialSavedViews initialSavedViews, InitialTagsAndTypes initialTagsAndTypes)
{
    public Task SaveNewUserAsync(AthlifyDbContext db, User user, CancellationToken cancellationToken)
        => TrySaveNewUserAsync(db, user, null, cancellationToken);

    public Task<bool> TrySaveNewUserAsync(
        AthlifyDbContext db,
        User user,
        Func<AthlifyDbContext, CancellationToken, Task<bool>>? precondition,
        CancellationToken cancellationToken)
        => db.Database.CreateExecutionStrategy().ExecuteAsync(async () =>
        {
            db.ChangeTracker.Clear();
            user.Id = 0;
            await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
            if (precondition is not null && !await precondition(db, cancellationToken))
            {
                return false;
            }

            db.Users.Add(user);
            await db.SaveChangesAsync(cancellationToken);
            initialSavedViews.Add(db, user);
            await initialTagsAndTypes.AddMissingAsync(db, user.Id, user.Language, cancellationToken);
            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return true;
        });
}
