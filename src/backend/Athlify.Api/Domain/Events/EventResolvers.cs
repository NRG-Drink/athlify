using Athlify.Api.Domain.Common;
using Athlify.Model.Bikes;
using Athlify.Model.Common;
using Athlify.Model.Database;
using Athlify.Model.Events;
using Athlify.Model.Gadgets;
using GreenDonut.Data;
using HotChocolate.Types.Pagination;
using HotChocolate.Types.Relay;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Events;

[QueryType]
public sealed partial class EventQuery
{
    private static readonly Func<SortDefinition<Event>, SortDefinition<Event>> DefaultOrder =
        sort => sort.AddDescending(e => e.StartDate).AddDescending(e => e.Id);

    [UseFiltering]
    [UseSorting]
    public async Task<PageConnection<Event>> GetEvents(
        PagingArguments pagingArgs,
        QueryContext<Event> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var page = await db.Events
            .With(query.Include(e => e.Id), DefaultOrder)
            .ToPageAsync(pagingArgs, cancellationToken);
        return new PageConnection<Event>(page);
    }
}

[MutationType]
public sealed partial class EventMutation(EventValidation eventValidation, EventNode eventNode)
{
    public async Task<Event> CreateEvent(
        EventInput @event,
        QueryContext<Event> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        eventValidation.ThrowIfInvalid(@event);
        var created = new Event();
        await ApplyAsync(created, @event, db, cancellationToken);
        db.Events.Add(created);
        await db.SaveChangesAsync(cancellationToken);
        return (await eventNode.GetAsync(created.Id, query, db, cancellationToken))!;
    }

    public async Task<Event?> UpdateEvent(
        [ID<Event>] int id,
        EventInput @event,
        QueryContext<Event> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        eventValidation.ThrowIfInvalid(@event);
        var existing = await db.Events.Include(e => e.Tags).Include(e => e.Type)
            .FirstOrDefaultAsync(e => e.Id == id, cancellationToken);
        if (existing is null)
        {
            return null;
        }

        await ApplyAsync(existing, @event, db, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
        return await eventNode.GetAsync(id, query, db, cancellationToken);
    }

    [ID<Event>]
    public async Task<int?> DeleteEvent(
        [ID<Event>] int id,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var existing = await db.Events.Include(e => e.Tags).FirstOrDefaultAsync(e => e.Id == id, cancellationToken);
        if (existing is null)
        {
            return null;
        }

        existing.Tags.Clear();
        db.Events.Remove(existing);
        await db.SaveChangesAsync(cancellationToken);
        return id;
    }

    private static async Task ApplyAsync(Event target, EventInput input, AthlifyDbContext db, CancellationToken cancellationToken)
    {
        var type = await Links.LoadOptionalAsync(db.EventTypes, input.TypeId, "Event type", cancellationToken);
        var bike = await Links.LoadOptionalAsync(db.Bikes, input.BikeId, "Bicycle", cancellationToken);
        var gadget = await Links.LoadOptionalAsync(db.Gadgets, input.GadgetId, "Gadget", cancellationToken);
        var tags = await Links.LoadAllAsync(db.Tags, input.TagIds, "Tag", cancellationToken);

        target.Name = input.Name.Trim();
        target.Type = type;
        target.TypeId = type?.Id;
        target.Bike = bike;
        target.BikeId = bike?.Id;
        target.Gadget = gadget;
        target.GadgetId = gadget?.Id;
        target.Description = Text.OrNull(input.Description);
        target.StartDate = input.StartDate;
        target.EndDate = input.EndDate;
        Links.ReplaceWith(target.Tags, tags);
    }
}

public sealed class EventNode
{
    public Task<Event?> GetAsync(
        [ID<Event>] int id,
        QueryContext<Event> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
        => Projection.FirstOrDefaultAsync(db.Events, id, query, cancellationToken);
}
