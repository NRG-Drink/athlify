using Athlify.Model.Activities;
using Athlify.Model.Database;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Activities;

public sealed class ActivityTypeNode
{
    public async Task<ActivityType?> GetAsync(
        [ID<ActivityType>] int id,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
        => await db.ActivityTypes.FirstOrDefaultAsync(t => t.Id == id, cancellationToken);
}
