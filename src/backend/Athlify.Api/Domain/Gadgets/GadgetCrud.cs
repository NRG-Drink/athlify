using Athlify.Api.Domain.Common;
using Athlify.Model.Common;
using Athlify.Model.Database;
using Athlify.Model.Gadgets;
using GreenDonut.Data;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Gadgets;

/// <summary>What only gadgets do: they edit the bicycles they are mounted on, are listed on activities and delete their photo with them.</summary>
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
        var bikes = await Links.LoadAllAsync(db.Bikes, input.BikeIds, "Bicycle", cancellationToken);
        Links.ReplaceWith(target.Bikes, bikes);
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

        var photo = await db.GadgetPhotos
            .SingleOrDefaultAsync(existingPhoto => existingPhoto.GadgetId == existing.Id, cancellationToken);
        if (photo is not null)
        {
            db.GadgetPhotos.Remove(photo);
        }
    }
}
