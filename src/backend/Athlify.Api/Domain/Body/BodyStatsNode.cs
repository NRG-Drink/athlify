using Athlify.Model.Body;
using Athlify.Model.Database;
using HotChocolate.Types.Relay;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Body;

/// <summary>Resolves <see cref="BodyStats"/> for the Relay <c>node(id:)</c> query.</summary>
public sealed class BodyStatsNode
{
    public async Task<BodyStats?> GetAsync(
        [ID<BodyStats>] int id,
        AthlifyDbContext db,
        CancellationToken cancellationToken) => await db.BodyStats
            .FirstOrDefaultAsync(b => b.Id == id, cancellationToken);
}
