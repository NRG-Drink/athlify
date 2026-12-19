using Athlify.Api.Domain.Common;
using Athlify.Model.Bikes;
using Athlify.Model.Database;
using GreenDonut.Data;

namespace Athlify.Api.Domain.Bikes;

public sealed class BikeNode
{
    public Task<Bike?> GetAsync(
        [ID<Bike>] int id,
        QueryContext<Bike> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
        => Projection.FirstOrDefaultAsync(db.Bikes, id, query, cancellationToken);
}
