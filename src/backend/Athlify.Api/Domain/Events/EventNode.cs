using Athlify.Api.Domain.Common;
using Athlify.Model.Database;
using Athlify.Model.Events;
using GreenDonut.Data;

namespace Athlify.Api.Domain.Events;

public sealed class EventNode
{
    public Task<Event?> GetAsync(
        [ID<Event>] int id,
        QueryContext<Event> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
        => Projection.FirstOrDefaultAsync(db.Events, id, query, cancellationToken);
}
