using Athlify.Api.Domain.Common;
using Athlify.Model.Bikes;
using Athlify.Model.Database;
using GreenDonut.Data;
using HotChocolate.Types.Relay;

namespace Athlify.Api.Domain.Maintenance;

public sealed class MaintenanceCycleNode
{
    public Task<MaintenanceCycle?> GetAsync(
        [ID<MaintenanceCycle>] int id,
        QueryContext<MaintenanceCycle> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
        => Projection.FirstOrDefaultAsync(db.MaintenanceCycles, id, query, cancellationToken);
}
