using Microsoft.EntityFrameworkCore;
using Athlify.Model.Database;

namespace Athlify.Api.Domain.Activities;

/// <summary>Batches <c>ActivityType.activityCount</c>; the query filters leave out deleted and merged-away activities.</summary>
public sealed class ActivityCountByTypeDataLoader(
    IServiceScopeFactory scopes,
    IBatchScheduler batchScheduler,
    DataLoaderOptions options)
    : BatchDataLoader<int, int>(batchScheduler, options)
{
    protected override async Task<IReadOnlyDictionary<int, int>> LoadBatchAsync(
        IReadOnlyList<int> keys,
        CancellationToken cancellationToken)
    {
        await using var scope = scopes.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        var counts = await db.ActivityTypes
            .Where(t => keys.Contains(t.Id))
            .Select(t => new { t.Id, Count = t.Activities.Count() })
            .ToListAsync(cancellationToken);
        return counts.ToDictionary(t => t.Id, t => t.Count);
    }
}
