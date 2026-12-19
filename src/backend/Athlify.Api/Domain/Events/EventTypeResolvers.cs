using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.Tags;
using Athlify.Model.Database;
using Athlify.Model.Events;
using Athlify.Model.Tags;
using GreenDonut.Data;
using HotChocolate.Types.Pagination;
using HotChocolate.Types.Relay;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Events;

[QueryType]
public sealed partial class EventTypeQuery
{
    private static readonly Func<SortDefinition<EventType>, SortDefinition<EventType>> DefaultOrder =
        sort => sort.AddAscending(t => t.NormalizedName).AddAscending(t => t.Id);

    [UseFiltering]
    [UseSorting]
    public async Task<PageConnection<EventType>> GetEventTypes(
        PagingArguments pagingArgs,
        QueryContext<EventType> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var page = await db.EventTypes
            .With(query.Include(t => t.Id), DefaultOrder)
            .ToPageAsync(pagingArgs, cancellationToken);
        return new PageConnection<EventType>(page);
    }
}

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

public sealed class EventTypeNode
{
    public async Task<EventType?> GetAsync(
        [ID<EventType>] int id,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
        => await db.EventTypes.FirstOrDefaultAsync(t => t.Id == id, cancellationToken);
}
