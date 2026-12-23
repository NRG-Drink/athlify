using Athlify.Model.Database;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Tags;

public sealed class TagNode
{
    public async Task<Tag?> GetAsync([ID<Tag>] int id, AthlifyDbContext db, CancellationToken cancellationToken)
        => await db.Tags.FirstOrDefaultAsync(t => t.Id == id, cancellationToken);
}
