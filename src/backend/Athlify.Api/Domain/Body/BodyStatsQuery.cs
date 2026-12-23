using Athlify.Model.Body;
using Athlify.Model.Database;
using GreenDonut.Data;
using HotChocolate.Types.Pagination;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Body;

[QueryType]
public sealed partial class BodyStatsQuery
{
    private static readonly Func<SortDefinition<BodyStats>, SortDefinition<BodyStats>> DefaultOrder =
        sort => sort.AddDescending(b => b.Date).AddDescending(b => b.Id);

    [UseFiltering]
    [UseSorting]
    public async Task<PageConnection<BodyStats>> GetBodyStats(
        PagingArguments pagingArgs,
        QueryContext<BodyStats> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var page = await db.BodyStats
            .With(query.Include(e => e.Id), DefaultOrder)
            .ToPageAsync(pagingArgs, cancellationToken);

        return new PageConnection<BodyStats>(page);
    }
}
