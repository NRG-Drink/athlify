using Athlify.Api.Domain.Equipment;
using Athlify.Model.Common;
using Athlify.Model.Database;
using Athlify.Model.Gadgets;
using GreenDonut.Data;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Gadgets;

/// <summary>Gadget-specific create, update and delete.</summary>
public sealed class GadgetCrud(EquipmentValidation validation) : EquipmentCrud<Gadget, GadgetInput>(validation)
{
    protected override DbSet<Gadget> Set(AthlifyDbContext db) => db.Gadgets;

    protected override IQueryable<Gadget> WithEditedLinks(IQueryable<Gadget> source)
        => source.Include(g => g.Tags).Include(g => g.Bikes);

    protected override IQueryable<Gadget> WithDeletedRecords(IQueryable<Gadget> source)
        => source
            .Include(g => g.Tags)
            .Include(g => g.Bikes)
            .Include(g => g.Activities)
            .Include(g => g.Events)
            .Include(g => g.MaintenanceCycles);

    protected override async Task ApplyLinksAsync(
        Gadget target,
        GadgetInput input,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var bikes = await db.Bikes.LoadAllAsync(input.BikeIds, "Bicycle", cancellationToken);
        target.Bikes.ReplaceWith(bikes);
    }

    protected override async Task RemoveDependentsAsync(
        Gadget existing,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        existing.Bikes.Clear();
        existing.Activities.Clear();
        foreach (var @event in existing.Events)
        {
            @event.GadgetId = null;
        }

        var photo = await db.Images
            .Include(image => image.Variants)
            .SingleOrDefaultAsync(image => image.GadgetId == existing.Id, cancellationToken);
        if (photo is not null)
        {
            db.Images.Remove(photo);
        }
    }
}
