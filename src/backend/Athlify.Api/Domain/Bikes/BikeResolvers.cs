using Athlify.Api.Domain.Common;
using GreenDonut.Data;
using HotChocolate.Types.Pagination;
using HotChocolate.Types.Relay;
using Microsoft.EntityFrameworkCore;
using Athlify.Model.Bikes;
using Athlify.Model.Common;
using Athlify.Model.Database;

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
public sealed partial class BikeMutation(BikeCrud crud)
{
    public Task<Bike> CreateBike(
        BikeInput bike,
        QueryContext<Bike> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken) =>
        crud.CreateAsync(bike, query, db, cancellationToken);

    public Task<Bike?> UpdateBike(
        [ID<Bike>] int id,
        BikeInput bike,
        QueryContext<Bike> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken) =>
        crud.UpdateAsync(id, bike, query, db, cancellationToken);

    [ID<Bike>]
    public Task<int?> DeleteBike(
        [ID<Bike>] int id,
        AthlifyDbContext db,
        CancellationToken cancellationToken) =>
        crud.DeleteAsync(id, db, cancellationToken);
}

/// <summary>What only bicycles do: they edit the gadgets mounted on them, and deleting one frees its activities and photo.</summary>
public sealed class BikeCrud(EquipmentValidation validation) : EquipmentCrud<Bike, BikeInput>(validation)
{
    protected override DbSet<Bike> Set(AthlifyDbContext db) => db.Bikes;

    protected override IQueryable<Bike> WithEditedLinks(IQueryable<Bike> source) =>
        source.Include(v => v.Tags).Include(v => v.Gadgets);

    protected override IQueryable<Bike> WithDeletedRecords(IQueryable<Bike> source) =>
        source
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

public sealed class BikeNode
{
    public Task<Bike?> GetAsync(
        [ID<Bike>] int id,
        QueryContext<Bike> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken) =>
        Projection.FirstOrDefaultAsync(db.Bikes, id, query, cancellationToken);
}
