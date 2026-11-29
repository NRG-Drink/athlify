using Athlify.Api.Database;
using Athlify.Api.Domain.Common;

namespace Athlify.Api.Domain.Gadgets;

/// <summary>
/// Batches <c>Gadget.totalDistance</c>, including the activities of the bicycles a gadget is mounted on. Each
/// batch uses its own scope and context, because the request's context may be in use by other resolvers or batches.
/// </summary>
public sealed class GadgetDistanceDataLoader(
    IServiceScopeFactory scopes,
    EquipmentUsageQuery usageQuery,
    IBatchScheduler batchScheduler,
    DataLoaderOptions options)
    : BatchDataLoader<int, double>(batchScheduler, options)
{
    protected override async Task<IReadOnlyDictionary<int, double>> LoadBatchAsync(
        IReadOnlyList<int> keys,
        CancellationToken cancellationToken)
    {
        await using var scope = scopes.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        var usage = await usageQuery.LoadAsync(db, [], keys, cancellationToken);
        return keys.Distinct().ToDictionary(id => id, id => usage.DistanceOfGadget(id));
    }
}
