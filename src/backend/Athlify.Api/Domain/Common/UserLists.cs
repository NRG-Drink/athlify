using Athlify.Model.Common;
using Athlify.Model.Database;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Athlify.Api.Domain.Common;

/// <summary>The rules shared by the lists of <see cref="UserListEntry"/>: names and saving.</summary>
public sealed class UserLists
{
    /// <summary>Rule of a name another entry of the same list already has.</summary>
    public const string NameTakenRule = "NAME_TAKEN";

    public async Task ThrowIfNameTakenAsync<T>(
        IQueryable<T> entries,
        string name,
        int? id,
        CancellationToken cancellationToken)
        where T : UserListEntry
    {
        var normalized = UserListEntry.Normalize(name);
        if (await entries.AnyAsync(e => e.NormalizedName == normalized && e.Id != id, cancellationToken))
        {
            throw NameTaken();
        }
    }

    public async Task SaveAsync(AthlifyDbContext db, CancellationToken cancellationToken)
    {
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception)
            when (exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            throw NameTaken();
        }
    }

    private GraphQLException NameTaken()
    {
        var errors = new ValidationErrors();
        errors.Add("An entry with this name already exists.", "name", NameTakenRule);
        return errors.ToException();
    }
}
