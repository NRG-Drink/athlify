using Athlify.Model.Database;

namespace Athlify.Api.Domain.Maintenance;

/// <summary>
/// Batches the calculated fields of maintenance cycles by cycle id, so the resolvers need nothing of the parent but
/// its id. Each batch uses its own scope and context, because the request's context may be in use by other
/// resolvers or batches.
/// </summary>
public sealed class MaintenanceProgressDataLoader(
    IServiceScopeFactory scopes,
    MaintenanceProgressQuery progressQuery,
    IBatchScheduler batchScheduler,
    DataLoaderOptions options)
    : BatchDataLoader<int, MaintenanceProgress>(batchScheduler, options)
{
    protected override async Task<IReadOnlyDictionary<int, MaintenanceProgress>> LoadBatchAsync(
        IReadOnlyList<int> keys,
        CancellationToken cancellationToken)
    {
        await using var scope = scopes.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        return await progressQuery.LoadAsync(
            db, db.MaintenanceCycles.Where(c => keys.Contains(c.Id)), cancellationToken);
    }
}
