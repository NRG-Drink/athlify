using Athlify.Model.Activities;
using Athlify.Model.Database;
using GreenDonut.Data;
using HotChocolate.Types.Pagination;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Activities;

[QueryType]
public sealed partial class ActivityTypeQuery
{
    private static readonly Func<SortDefinition<ActivityType>, SortDefinition<ActivityType>> DefaultOrder =
        sort => sort.AddAscending(t => t.NormalizedName).AddAscending(t => t.Id);

    [UseFiltering]
    [UseSorting]
    public async Task<PageConnection<ActivityType>> GetActivityTypes(
        PagingArguments pagingArgs,
        QueryContext<ActivityType> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var page = await db.ActivityTypes
            .With(query.Include(t => t.Id), DefaultOrder)
            .ToPageAsync(pagingArgs, cancellationToken);
        return new PageConnection<ActivityType>(page);
    }
}
