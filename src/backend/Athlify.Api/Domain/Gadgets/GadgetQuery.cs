using Athlify.Model.Database;
using Athlify.Model.Gadgets;
using GreenDonut.Data;
using HotChocolate.Types.Pagination;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Gadgets;

[QueryType]
public sealed partial class GadgetQuery
{
    private static readonly Func<SortDefinition<Gadget>, SortDefinition<Gadget>> DefaultOrder =
        sort => sort.AddAscending(g => g.Brand).AddAscending(g => g.Model).AddAscending(g => g.Id);

    [UseFiltering]
    [UseSorting]
    public async Task<PageConnection<Gadget>> GetGadgets(
        PagingArguments pagingArgs,
        QueryContext<Gadget> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var page = await db.Gadgets
            .With(query.Include(g => g.Id), DefaultOrder)
            .ToPageAsync(pagingArgs, cancellationToken);
        return new PageConnection<Gadget>(page);
    }
}
