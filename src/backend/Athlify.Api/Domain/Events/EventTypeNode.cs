using Athlify.Model.Database;
using Athlify.Model.Events;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Events;

public sealed class EventTypeNode
{
    public async Task<EventType?> GetAsync(
        [ID<EventType>] int id,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
        => await db.EventTypes.FirstOrDefaultAsync(t => t.Id == id, cancellationToken);
}
