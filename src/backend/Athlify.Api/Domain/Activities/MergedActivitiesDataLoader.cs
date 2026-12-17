using Microsoft.EntityFrameworkCore;
using Athlify.Model.Activities;
using Athlify.Model.Bikes;
using Athlify.Model.Database;

namespace Athlify.Api.Domain.Activities;

/// <summary>
/// Batches <c>Activity.mergedActivities</c>. The originals are hidden by a query filter, so a projection cannot
/// reach them; each batch uses its own scope and context, because the request's context may be in use elsewhere.
/// </summary>
public sealed class MergedActivitiesDataLoader(
    IServiceScopeFactory scopes,
    IBatchScheduler batchScheduler,
    DataLoaderOptions options)
    : BatchDataLoader<int, IReadOnlyList<Activity>>(batchScheduler, options)
{
    protected override async Task<IReadOnlyDictionary<int, IReadOnlyList<Activity>>> LoadBatchAsync(
        IReadOnlyList<int> keys,
        CancellationToken cancellationToken)
    {
        await using var scope = scopes.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        var originals = await ActivityMerging.WithoutMemberFilter(db)
            .AsNoTracking()
            .Include(a => a.Type)
            .Include(a => a.Bike)
            .Include(a => a.Tags)
            .Include(a => a.Gadgets)
            .Where(a => a.MergedIntoId != null && keys.Contains(a.MergedIntoId.Value))
            .OrderBy(a => a.Date)
            .ThenBy(a => a.Id)
            .ToListAsync(cancellationToken);
        var byMerge = originals.ToLookup(a => a.MergedIntoId!.Value);
        return keys.Distinct().ToDictionary(id => id, id => (IReadOnlyList<Activity>)byMerge[id].ToList());
    }
}
