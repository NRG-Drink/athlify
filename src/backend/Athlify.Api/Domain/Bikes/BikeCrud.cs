using Athlify.Api.Domain.Equipment;
using Athlify.Model.Bikes;
using Athlify.Model.Common;
using Athlify.Model.Database;
using GreenDonut.Data;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Bikes;

/// <summary>Bicycle-specific create, update and delete.</summary>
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
        var gadgets = await db.Gadgets.LoadAllAsync(input.GadgetIds, "Gadget", cancellationToken);
        target.Gadgets.ReplaceWith(gadgets);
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
        var photo = await db.Images
            .Include(image => image.Variants)
            .SingleOrDefaultAsync(image => image.BikeId == existing.Id, cancellationToken);
        if (photo is not null)
        {
            db.Images.Remove(photo);
        }
    }
}
