using Athlify.Model.Database;
using Athlify.Model.SavedViews;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.SavedViews;

public sealed class SavedViewNode
{
    public async Task<SavedView?> GetAsync([ID<SavedView>] int id, AthlifyDbContext db, CancellationToken cancellationToken)
        => await db.SavedViews.FirstOrDefaultAsync(v => v.Id == id, cancellationToken);
}
