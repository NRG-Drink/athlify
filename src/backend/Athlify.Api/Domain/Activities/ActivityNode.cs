using Athlify.Api.Domain.Common;
using Athlify.Model.Activities;
using Athlify.Model.Database;
using GreenDonut.Data;

namespace Athlify.Api.Domain.Activities;

public sealed class ActivityNode
{
    public Task<Activity?> GetAsync(
        [ID<Activity>] int id,
        QueryContext<Activity> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
        => Projection.FirstOrDefaultAsync(db.Activities, id, query, cancellationToken);
}
