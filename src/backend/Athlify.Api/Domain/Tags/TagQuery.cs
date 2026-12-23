using Athlify.Model.Database;
using GreenDonut.Data;
using HotChocolate.Types.Pagination;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Tags;

[QueryType]
public sealed partial class TagQuery
{
    private static readonly Func<SortDefinition<Tag>, SortDefinition<Tag>> DefaultOrder =
        sort => sort.AddAscending(t => t.NormalizedName).AddAscending(t => t.Id);

    [UseFiltering]
    [UseSorting]
    public async Task<PageConnection<Tag>> GetTags(
        PagingArguments pagingArgs,
        QueryContext<Tag> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var page = await db.Tags
            .With(query.Include(t => t.Id), DefaultOrder)
            .ToPageAsync(pagingArgs, cancellationToken);
        return new PageConnection<Tag>(page);
    }
}
