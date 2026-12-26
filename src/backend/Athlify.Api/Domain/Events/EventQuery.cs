using Athlify.Model.Database;
using Athlify.Model.Events;
using GreenDonut.Data;
using HotChocolate.Types.Pagination;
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
