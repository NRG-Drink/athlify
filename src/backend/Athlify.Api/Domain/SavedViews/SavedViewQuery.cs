using Athlify.Model.Database;
using Athlify.Model.SavedViews;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.SavedViews;

[QueryType]
public sealed partial class SavedViewQuery
{
    public async Task<IReadOnlyList<SavedView>> GetSavedViews(
        SavedViewScope scope,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
        => await SavedView.InUserOrder(db.SavedViews.Where(v => v.Scope == scope))
            .ToListAsync(cancellationToken);
}
