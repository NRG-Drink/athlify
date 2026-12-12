using Microsoft.EntityFrameworkCore;
using Athlify.Model.Database;

namespace Athlify.Api.Domain.Tags;

/// <summary>Batches <c>Tag.usage</c>; the query filters leave out deleted and merged-away activities.</summary>
public sealed class TagUsageDataLoader(
    IServiceScopeFactory scopes,
    IBatchScheduler batchScheduler,
    DataLoaderOptions options)
    : BatchDataLoader<int, TagUsage>(batchScheduler, options)
{
    protected override async Task<IReadOnlyDictionary<int, TagUsage>> LoadBatchAsync(
        IReadOnlyList<int> keys,
        CancellationToken cancellationToken)
    {
        await using var scope = scopes.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        var counts = await db.Tags
            .Where(t => keys.Contains(t.Id))
            .Select(t => new
            {
                t.Id,
                Activities = t.Activities.Count(),
                Bikes = t.Bikes.Count(),
                Gadgets = t.Gadgets.Count(),
                Events = t.Events.Count(),
            })
            .ToListAsync(cancellationToken);
        return counts.ToDictionary(t => t.Id, t => new TagUsage(t.Activities, t.Bikes, t.Gadgets, t.Events));
    }
}
