using Athlify.Api.Database;
using Athlify.Api.Domain.Common;

namespace Athlify.Api.Domain.Vehicles;

/// <summary>
/// Batches <c>Vehicle.totalDistance</c>. Each batch uses its own scope and context, because the request's context
/// may be in use by other resolvers or batches at the same time.
/// </summary>
public sealed class VehicleDistanceDataLoader(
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
        var usage = await usageQuery.LoadAsync(db, keys, [], null, cancellationToken);
        return keys.Distinct().ToDictionary(id => id, id => usage.DistanceOfVehicle(id));
    }
}
