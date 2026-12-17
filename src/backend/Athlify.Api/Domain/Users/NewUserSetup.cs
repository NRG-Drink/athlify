using Athlify.Api.Domain.SavedViews;
using Athlify.Api.Domain.Tags;
using Microsoft.EntityFrameworkCore;
using Athlify.Model.Database;
using Athlify.Model.Tags;
using Athlify.Model.Users;

namespace Athlify.Api.Domain.Users;

/// <summary>Saves a new account together with the data every user starts with.</summary>
public sealed class NewUserSetup(InitialSavedViews initialSavedViews, InitialTagsAndTypes initialTagsAndTypes)
{
    /// <summary>
    /// Saves a new user and their initial data in one transaction. It runs inside the execution strategy, so a
    /// transient failure repeats the whole unit.
    /// </summary>
    public Task SaveNewUserAsync(AthlifyDbContext db, User user, CancellationToken cancellationToken) =>
        TrySaveNewUserAsync(db, user, null, cancellationToken);

    /// <summary>
    /// Like <see cref="SaveNewUserAsync"/>, but runs <paramref name="precondition"/> first inside the same
    /// transaction. When it returns <c>false</c> nothing is saved and the result is <c>false</c>.
    /// </summary>
    public Task<bool> TrySaveNewUserAsync(
        AthlifyDbContext db,
        User user,
        Func<AthlifyDbContext, CancellationToken, Task<bool>>? precondition,
        CancellationToken cancellationToken) =>
        db.Database.CreateExecutionStrategy().ExecuteAsync(async () =>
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
