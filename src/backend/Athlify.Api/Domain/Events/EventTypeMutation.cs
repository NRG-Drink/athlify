using Athlify.Api.Domain.Common;
using Athlify.Model.Database;
using Athlify.Model.Events;
using Athlify.Model.Tags;
using GreenDonut.Data;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Events;

[MutationType]
public sealed partial class EventTypeMutation(EventTypeValidation eventTypeValidation, UserLists userLists)
{
    public async Task<EventType> CreateEventType(
        EventTypeInput eventType,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        eventTypeValidation.ThrowIfInvalid(eventType);
        await userLists.ThrowIfNameTakenAsync(db.EventTypes, eventType.Name, null, cancellationToken);

        var created = new EventType { Color = eventType.Color ?? TagColor.Gray };
        created.Rename(eventType.Name);
        db.EventTypes.Add(created);
        await userLists.SaveAsync(db, cancellationToken);
        return created;
    }

    public async Task<EventType?> UpdateEventType(
        [ID<EventType>] int id,
        EventTypeInput eventType,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var existing = await db.EventTypes.FirstOrDefaultAsync(t => t.Id == id, cancellationToken);
        if (existing is null)
        {
            return null;
        }

        eventTypeValidation.ThrowIfInvalid(eventType);
        await userLists.ThrowIfNameTakenAsync(db.EventTypes, eventType.Name, id, cancellationToken);
        existing.Rename(eventType.Name);
        existing.Color = eventType.Color ?? existing.Color;
        await userLists.SaveAsync(db, cancellationToken);
        return existing;
    }

    [ID<EventType>]
    public async Task<int?> DeleteEventType(
        [ID<EventType>] int id,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var existing = await db.EventTypes
            .Include(t => t.Events)
            .FirstOrDefaultAsync(t => t.Id == id, cancellationToken);
        if (existing is null)
        {
            return null;
        }

        existing.Events.Clear();
        db.EventTypes.Remove(existing);
        await db.SaveChangesAsync(cancellationToken);
        return id;
    }
}
