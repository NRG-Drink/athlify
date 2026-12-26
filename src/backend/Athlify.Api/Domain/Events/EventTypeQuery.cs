using Athlify.Model.Database;
using Athlify.Model.Events;
using GreenDonut.Data;
using HotChocolate.Types.Pagination;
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
