using Athlify.Api.Database;
using Athlify.Api.Domain.Common;
using GreenDonut.Data;
using HotChocolate.Types.Pagination;
using HotChocolate.Types.Relay;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Bikes;

[QueryType]
public sealed partial class BikeQuery
{
    private static readonly Func<SortDefinition<Bike>, SortDefinition<Bike>> DefaultOrder =
        sort => sort.AddAscending(v => v.Brand).AddAscending(v => v.Model).AddAscending(v => v.Id);

    [UseFiltering]
    [UseSorting]
    public async Task<PageConnection<Bike>> GetBikes(
        PagingArguments pagingArgs,
        QueryContext<Bike> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var page = await db.Bikes
            .With(query.Include(v => v.Id), DefaultOrder)
            .ToPageAsync(pagingArgs, cancellationToken);
        return new PageConnection<Bike>(page);
    }
}

[MutationType]
public sealed partial class BikeMutation(EquipmentValidation equipmentValidation, BikeNode bikeNode)
{
    public async Task<Bike> CreateBike(
        BikeInput bike,
        QueryContext<Bike> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        equipmentValidation.ThrowIfInvalid(bike);
        var created = new Bike();
        await ApplyAsync(created, bike, db, cancellationToken);
        db.Bikes.Add(created);
        await db.SaveChangesAsync(cancellationToken);
        return (await bikeNode.GetAsync(created.Id, query, db, cancellationToken))!;
    }

    public async Task<Bike?> UpdateBike(
        [ID<Bike>] int id,
        BikeInput bike,
        QueryContext<Bike> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        equipmentValidation.ThrowIfInvalid(bike);
        var existing = await db.Bikes.Include(v => v.Tags).FirstOrDefaultAsync(v => v.Id == id, cancellationToken);
        if (existing is null)
        {
            return null;
        }

        await ApplyAsync(existing, bike, db, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
        return await bikeNode.GetAsync(id, query, db, cancellationToken);
    }

    [ID<Bike>]
    public async Task<int?> DeleteBike(
        [ID<Bike>] int id,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var existing = await db.Bikes
            .IgnoreQueryFilters([AthlifyDbContext.NotDeletedFilter])
            .Include(v => v.Tags)
            .Include(v => v.Gadgets)
            .Include(v => v.Activities)
            .Include(v => v.MaintenanceCycles)
            .FirstOrDefaultAsync(v => v.Id == id, cancellationToken);
        if (existing is null)
        {
            return null;
        }

        foreach (var activity in existing.Activities)
        {
            activity.BikeId = null;
        }

        existing.Tags.Clear();
        existing.Gadgets.Clear();
        db.MaintenanceCycles.RemoveRange(existing.MaintenanceCycles);
        var photo = await db.BikePhotos
            .SingleOrDefaultAsync(existingPhoto => existingPhoto.BikeId == id, cancellationToken);
        if (photo is not null)
        {
            db.BikePhotos.Remove(photo);
        }
        db.Bikes.Remove(existing);
        await db.SaveChangesAsync(cancellationToken);
        return id;
    }

    private async Task ApplyAsync(Bike target, BikeInput input, AthlifyDbContext db, CancellationToken cancellationToken)
    {
        var tags = await Links.LoadAllAsync(db.Tags, input.TagIds, "Tag", cancellationToken);

        equipmentValidation.Apply(target, input);
        Links.ReplaceWith(target.Tags, tags);
    }
}

public sealed class BikeNode
{
    public Task<Bike?> GetAsync(
        [ID<Bike>] int id,
        QueryContext<Bike> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken) =>
        Projection.FirstOrDefaultAsync(db.Bikes, id, query, cancellationToken);
}
