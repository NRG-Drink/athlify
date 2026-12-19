using Athlify.Api.Domain.Common;
using Athlify.Model.Bikes;
using Athlify.Model.Common;
using Athlify.Model.Database;
using GreenDonut.Data;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Bikes;

/// <summary>What only bicycles do: they edit the gadgets mounted on them, and deleting one frees its activities and photo.</summary>
public sealed class BikeCrud(EquipmentValidation validation) : EquipmentCrud<Bike, BikeInput>(validation)
{
    protected override DbSet<Bike> Set(AthlifyDbContext db) => db.Bikes;

    protected override IQueryable<Bike> WithEditedLinks(IQueryable<Bike> source)
        => source.Include(v => v.Tags).Include(v => v.Gadgets);

    protected override IQueryable<Bike> WithDeletedRecords(IQueryable<Bike> source)
        => source
            .Include(v => v.Tags)
            .Include(v => v.Gadgets)
            .Include(v => v.Activities)
            .Include(v => v.Events)
            .Include(v => v.MaintenanceCycles);

    protected override async Task ApplyLinksAsync(
        Bike target,
        BikeInput input,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var gadgets = await Links.LoadAllAsync(db.Gadgets, input.GadgetIds, "Gadget", cancellationToken);
        Links.ReplaceWith(target.Gadgets, gadgets);
    }

    protected override async Task RemoveDependentsAsync(
        Bike existing,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        foreach (var activity in existing.Activities)
        {
            activity.BikeId = null;
        }

        foreach (var @event in existing.Events)
        {
            @event.BikeId = null;
        }

        existing.Gadgets.Clear();
        var photo = await db.BikePhotos
            .SingleOrDefaultAsync(existingPhoto => existingPhoto.BikeId == existing.Id, cancellationToken);
        if (photo is not null)
        {
            db.BikePhotos.Remove(photo);
        }
    }
}
