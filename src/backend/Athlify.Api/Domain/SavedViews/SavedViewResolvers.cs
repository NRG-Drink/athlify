using HotChocolate.Types.Relay;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using Athlify.Model.Database;
using Athlify.Model.SavedViews;

namespace Athlify.Api.Domain.SavedViews;

[QueryType]
public sealed partial class SavedViewQuery
{
    public async Task<IReadOnlyList<SavedView>> GetSavedViews(
        SavedViewScope scope,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        return await SavedView.InUserOrder(db.SavedViews.Where(v => v.Scope == scope))
            .ToListAsync(cancellationToken);
    }
}

[MutationType]
public sealed partial class SavedViewMutation(SavedViewValidation savedViewValidation)
{
    public async Task<SavedView> SaveSavedView(
        SavedViewInput savedView,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        savedViewValidation.ThrowIfInvalid(savedView);
        var name = savedView.Name.Trim();

        var existing = await FindAsync(db, savedView.Scope, name, cancellationToken);
        if (existing is null)
        {
            if (await db.SavedViews.CountAsync(v => v.Scope == savedView.Scope, cancellationToken)
                >= SavedViewValidation.MaxViewsPerScope)
            {
                savedViewValidation.ThrowLimitReached();
            }

            var lastPosition = await db.SavedViews
                .Where(v => v.Scope == savedView.Scope)
                .MaxAsync(v => (int?)v.Position, cancellationToken);
            existing = new SavedView { Scope = savedView.Scope, Name = name, Position = (lastPosition ?? 0) + 1 };
            db.SavedViews.Add(existing);
        }

        Apply(existing, savedView);
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (exception.InnerException is PostgresException { SqlState: "23505" })
        {
            db.Entry(existing).State = EntityState.Detached;
            var concurrent = await FindAsync(db, savedView.Scope, name, cancellationToken);
            if (concurrent is null)
            {
                throw;
            }

            existing = concurrent;
            Apply(existing, savedView);
            await db.SaveChangesAsync(cancellationToken);
        }

        return existing;
    }

    [ID<SavedView>]
    public async Task<int?> DeleteSavedView(
        [ID<SavedView>] int id,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var existing = await db.SavedViews.FirstOrDefaultAsync(v => v.Id == id, cancellationToken);
        if (existing is null)
        {
            return null;
        }

        db.SavedViews.Remove(existing);
        await db.SaveChangesAsync(cancellationToken);
        return id;
    }

    public async Task<SavedView?> UpdateSavedView(
        [ID<SavedView>] int id,
        SavedViewUpdateInput savedView,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        savedViewValidation.ThrowIfInvalid(savedView);
        var existing = await db.SavedViews.FirstOrDefaultAsync(v => v.Id == id, cancellationToken);
        if (existing is null)
        {
            return null;
        }

        if (savedView.Name is not null)
        {
            var name = savedView.Name.Trim();
            if (await db.SavedViews.AnyAsync(
                    v => v.Scope == existing.Scope && v.Name == name && v.Id != id, cancellationToken))
            {
                savedViewValidation.ThrowNameTaken();
            }

            existing.Name = name;
        }

        existing.Version = savedView.Version;
        existing.Data = savedView.Data.GetRawText();
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (exception.InnerException is PostgresException { SqlState: "23505" })
        {
            savedViewValidation.ThrowNameTaken();
        }

        return existing;
    }

    public async Task<IReadOnlyList<SavedView>> ReorderSavedViews(
        SavedViewScope scope,
        [ID<SavedView>] int[] ids,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var views = await SavedView.InUserOrder(db.SavedViews.Where(v => v.Scope == scope))
            .ToListAsync(cancellationToken);
        var viewsById = views.ToDictionary(v => v.Id);
        var listed = ids.Distinct().Where(viewsById.ContainsKey).Select(id => viewsById[id]).ToList();
        var ordered = listed.Concat(views.Except(listed)).ToList();
        for (var position = 0; position < ordered.Count; position++)
        {
            ordered[position].Position = position;
        }

        await db.SaveChangesAsync(cancellationToken);
        return ordered;
    }

    private static Task<SavedView?> FindAsync(
        AthlifyDbContext db, SavedViewScope scope, string name, CancellationToken cancellationToken) =>
        db.SavedViews.FirstOrDefaultAsync(v => v.Scope == scope && v.Name == name, cancellationToken);

    private static void Apply(SavedView target, SavedViewInput input)
    {
        target.Version = input.Version;
        target.Data = input.Data.GetRawText();
    }
}

public sealed class SavedViewNode
{
    public async Task<SavedView?> GetAsync([ID<SavedView>] int id, AthlifyDbContext db, CancellationToken cancellationToken) =>
        await db.SavedViews.FirstOrDefaultAsync(v => v.Id == id, cancellationToken);
}
