using Athlify.Api.Database;
using Athlify.Api.Domain.Common;
using GreenDonut.Data;
using HotChocolate.Types.Pagination;
using HotChocolate.Types.Relay;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Vehicles;

[QueryType]
public sealed partial class VehicleQuery
{
    private static readonly Func<SortDefinition<Vehicle>, SortDefinition<Vehicle>> DefaultOrder =
        sort => sort.AddAscending(v => v.Brand).AddAscending(v => v.Model).AddAscending(v => v.Id);

    [UseFiltering]
    [UseSorting]
    public async Task<PageConnection<Vehicle>> GetVehicles(
        PagingArguments pagingArgs,
        QueryContext<Vehicle> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var page = await db.Vehicles
            .With(query.Include(v => v.Id), DefaultOrder)
            .ToPageAsync(pagingArgs, cancellationToken);
        return new PageConnection<Vehicle>(page);
    }
}

[MutationType]
public sealed partial class VehicleMutation(VehicleCrud crud)
{
    public Task<Vehicle> CreateVehicle(
        VehicleInput vehicle,
        QueryContext<Vehicle> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken) =>
        crud.CreateAsync(vehicle, query, db, cancellationToken);

    public Task<Vehicle?> UpdateVehicle(
        [ID<Vehicle>] int id,
        VehicleInput vehicle,
        QueryContext<Vehicle> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken) =>
        crud.UpdateAsync(id, vehicle, query, db, cancellationToken);

    [ID<Vehicle>]
    public Task<int?> DeleteVehicle(
        [ID<Vehicle>] int id,
        AthlifyDbContext db,
        CancellationToken cancellationToken) =>
        crud.DeleteAsync(id, db, cancellationToken);
}

/// <summary>What only bicycles do: they have no links to edit, and deleting one frees its activities and photo.</summary>
public sealed class VehicleCrud(EquipmentValidation validation) : EquipmentCrud<Vehicle, VehicleInput>(validation)
{
    protected override DbSet<Vehicle> Set(AthlifyDbContext db) => db.Vehicles;

    protected override IQueryable<Vehicle> WithEditedLinks(IQueryable<Vehicle> source) =>
        source.Include(v => v.Tags);

    protected override IQueryable<Vehicle> WithDeletedRecords(IQueryable<Vehicle> source) =>
        source
            .Include(v => v.Tags)
            .Include(v => v.Gadgets)
            .Include(v => v.Activities)
            .Include(v => v.MaintenanceCycles);

    protected override Task ApplyLinksAsync(
        Vehicle target,
        VehicleInput input,
        AthlifyDbContext db,
        CancellationToken cancellationToken) =>
        Task.CompletedTask;

    protected override async Task RemoveDependentsAsync(
        Vehicle existing,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        foreach (var activity in existing.Activities)
        {
            activity.VehicleId = null;
        }

        existing.Gadgets.Clear();
        var photo = await db.VehiclePhotos
            .SingleOrDefaultAsync(existingPhoto => existingPhoto.VehicleId == existing.Id, cancellationToken);
        if (photo is not null)
        {
            db.VehiclePhotos.Remove(photo);
        }
    }
}

public sealed class VehicleNode
{
    public Task<Vehicle?> GetAsync(
        [ID<Vehicle>] int id,
        QueryContext<Vehicle> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken) =>
        Projection.FirstOrDefaultAsync(db.Vehicles, id, query, cancellationToken);
}
