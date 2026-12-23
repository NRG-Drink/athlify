using Athlify.Model.Bikes;
using Athlify.Model.Database;
using GreenDonut.Data;
using HotChocolate.Types.Pagination;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Bikes;

[QueryType]
public sealed partial class BikeQuery
{
    private static readonly Func<SortDefinition<Bike>, SortDefinition<Bike>> DefaultOrder =
        sort => sort.AddAscending(v => v.Brand).AddAscending(v => v.Model).AddAscending(v => v.Id);

    [UseFiltering]
    [UseSorting]
    public async Task<PageConnection<Bike>> GetBikes(
        PagingArguments pagingArgs,
        QueryContext<Bike> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var page = await db.Bikes
            .With(query.Include(v => v.Id), DefaultOrder)
            .ToPageAsync(pagingArgs, cancellationToken);
        return new PageConnection<Bike>(page);
    }
}
