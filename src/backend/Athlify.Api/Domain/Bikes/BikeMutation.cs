using Athlify.Api.Domain.Common;
using Athlify.Model.Bikes;
using Athlify.Model.Database;
using GreenDonut.Data;

namespace Athlify.Api.Domain.Bikes;

[MutationType]
public sealed partial class BikeMutation(BikeCrud crud)
{
    public Task<Bike> CreateBike(
        BikeInput bike,
        QueryContext<Bike> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
        => crud.CreateAsync(bike, query, db, cancellationToken);

    public Task<Bike?> UpdateBike(
        [ID<Bike>] int id,
        BikeInput bike,
        QueryContext<Bike> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
        => crud.UpdateAsync(id, bike, query, db, cancellationToken);

    [ID<Bike>]
    public Task<int?> DeleteBike(
        [ID<Bike>] int id,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
        => crud.DeleteAsync(id, db, cancellationToken);
}
