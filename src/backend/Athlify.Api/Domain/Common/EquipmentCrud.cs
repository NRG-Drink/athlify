using GreenDonut.Data;
using Microsoft.EntityFrameworkCore;
using Athlify.Model.Common;
using Athlify.Model.Database;

namespace Athlify.Api.Domain.Common;

/// <summary>
/// Create, update and delete of equipment. A subclass names its table and states what differs between bicycles
/// and gadgets: the links it edits and the records it leaves behind when it is deleted.
/// </summary>
public abstract class EquipmentCrud<TEquipment, TInput>(EquipmentValidation validation)
    where TEquipment : Equipment, new()
    where TInput : EquipmentInput
{
    protected abstract DbSet<TEquipment> Set(AthlifyDbContext db);

    protected abstract IQueryable<TEquipment> WithEditedLinks(IQueryable<TEquipment> source);

    protected abstract IQueryable<TEquipment> WithDeletedRecords(IQueryable<TEquipment> source);

    protected abstract Task ApplyLinksAsync(
        TEquipment target,
        TInput input,
        AthlifyDbContext db,
        CancellationToken cancellationToken);

    protected abstract Task RemoveDependentsAsync(
        TEquipment existing,
        AthlifyDbContext db,
        CancellationToken cancellationToken);

    public async Task<TEquipment> CreateAsync(
        TInput input,
        QueryContext<TEquipment> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        validation.ThrowIfInvalid(input);
        var created = new TEquipment();
        await ApplyAsync(created, input, db, cancellationToken);
        Set(db).Add(created);
        await db.SaveChangesAsync(cancellationToken);
        return (await Projection.FirstOrDefaultAsync(Set(db), created.Id, query, cancellationToken))!;
    }

    public async Task<TEquipment?> UpdateAsync(
        int id,
        TInput input,
        QueryContext<TEquipment> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        validation.ThrowIfInvalid(input);
        var existing = await WithEditedLinks(Set(db)).FirstOrDefaultAsync(e => e.Id == id, cancellationToken);
        if (existing is null)
        {
            return null;
        }

        await ApplyAsync(existing, input, db, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
        return await Projection.FirstOrDefaultAsync(Set(db), id, query, cancellationToken);
    }

    public async Task<int?> DeleteAsync(int id, AthlifyDbContext db, CancellationToken cancellationToken)
    {
        var existing = await WithDeletedRecords(Set(db).IgnoreQueryFilters([AthlifyDbContext.NotDeletedFilter]))
            .FirstOrDefaultAsync(e => e.Id == id, cancellationToken);
        if (existing is null)
        {
            return null;
        }

        existing.Tags.Clear();
        db.MaintenanceCycles.RemoveRange(existing.MaintenanceCycles);
        await RemoveDependentsAsync(existing, db, cancellationToken);
        Set(db).Remove(existing);
        await db.SaveChangesAsync(cancellationToken);
        return id;
    }

    private async Task ApplyAsync(TEquipment target, TInput input, AthlifyDbContext db, CancellationToken cancellationToken)
    {
        var tags = await Links.LoadAllAsync(db.Tags, input.TagIds, "Tag", cancellationToken);
        await ApplyLinksAsync(target, input, db, cancellationToken);

        validation.Apply(target, input);
        Links.ReplaceWith(target.Tags, tags);
    }
}
