using Athlify.Model.Common;
using Athlify.Api.Domain.Common;
using GreenDonut.Data;
using HotChocolate.Types.Pagination;
using HotChocolate.Types.Relay;
using Microsoft.EntityFrameworkCore;
using Athlify.Model.Database;
using Athlify.Model.Gadgets;

namespace Athlify.Api.Domain.Gadgets;

[QueryType]
public sealed partial class GadgetQuery
{
    private static readonly Func<SortDefinition<Gadget>, SortDefinition<Gadget>> DefaultOrder =
        sort => sort.AddAscending(g => g.Brand).AddAscending(g => g.Model).AddAscending(g => g.Id);

    [UseFiltering]
    [UseSorting]
    public async Task<PageConnection<Gadget>> GetGadgets(
        PagingArguments pagingArgs,
        QueryContext<Gadget> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var page = await db.Gadgets
            .With(query.Include(g => g.Id), DefaultOrder)
            .ToPageAsync(pagingArgs, cancellationToken);
        return new PageConnection<Gadget>(page);
    }
}

[MutationType]
public sealed partial class GadgetMutation(GadgetCrud crud)
{
    public Task<Gadget> CreateGadget(
        GadgetInput gadget,
        QueryContext<Gadget> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken) =>
        crud.CreateAsync(gadget, query, db, cancellationToken);

    public Task<Gadget?> UpdateGadget(
        [ID<Gadget>] int id,
        GadgetInput gadget,
        QueryContext<Gadget> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken) =>
        crud.UpdateAsync(id, gadget, query, db, cancellationToken);

    [ID<Gadget>]
    public Task<int?> DeleteGadget(
        [ID<Gadget>] int id,
        AthlifyDbContext db,
        CancellationToken cancellationToken) =>
        crud.DeleteAsync(id, db, cancellationToken);
}

/// <summary>What only gadgets do: they edit the bicycles they are mounted on, are listed on activities and delete their photo with them.</summary>
public sealed class GadgetCrud(EquipmentValidation validation) : EquipmentCrud<Gadget, GadgetInput>(validation)
{
    protected override DbSet<Gadget> Set(AthlifyDbContext db) => db.Gadgets;

    protected override IQueryable<Gadget> WithEditedLinks(IQueryable<Gadget> source) =>
        source.Include(g => g.Tags).Include(g => g.Bikes);

    protected override IQueryable<Gadget> WithDeletedRecords(IQueryable<Gadget> source) =>
        source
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

public sealed class GadgetNode
{
    public Task<Gadget?> GetAsync(
        [ID<Gadget>] int id,
        QueryContext<Gadget> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken) =>
        Projection.FirstOrDefaultAsync(db.Gadgets, id, query, cancellationToken);
}
