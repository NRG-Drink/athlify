using Microsoft.EntityFrameworkCore;
using Athlify.Model.Database;

namespace Athlify.Api.Domain.Events;

/// <summary>Batches <c>EventType.eventCount</c>.</summary>
public sealed class EventCountByTypeDataLoader(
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
        var counts = await db.EventTypes
            .Where(t => keys.Contains(t.Id))
            .Select(t => new { t.Id, Count = t.Events.Count() })
            .ToListAsync(cancellationToken);
        return counts.ToDictionary(t => t.Id, t => t.Count);
    }
}
