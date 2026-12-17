using Athlify.Model.Database;

namespace Athlify.Api.Domain.Common;

/// <summary>
/// Batches <c>totalDistance</c> and <c>totalTime</c> of bicycles and gadgets as <see cref="EquipmentUsage"/> counts
/// them. Each batch uses its own scope and context, because the request's context may be in use by other resolvers
/// or batches.
/// </summary>
public sealed class EquipmentTotalsDataLoader(
    IServiceScopeFactory scopes,
    EquipmentUsageQuery usageQuery,
    IBatchScheduler batchScheduler,
    DataLoaderOptions options)
    : BatchDataLoader<EquipmentKey, EquipmentTotals>(batchScheduler, options)
{
    protected override async Task<IReadOnlyDictionary<EquipmentKey, EquipmentTotals>> LoadBatchAsync(
        IReadOnlyList<EquipmentKey> keys,
        CancellationToken cancellationToken)
    {
        await using var scope = scopes.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        var bikeIds = IdsOf(keys, EquipmentKind.Bike);
        var gadgetIds = IdsOf(keys, EquipmentKind.Gadget);
        var usage = await usageQuery.LoadAsync(db, bikeIds, gadgetIds, null, cancellationToken);
        return keys.Distinct().ToDictionary(
            key => key,
            key => key.Kind == EquipmentKind.Gadget ? usage.TotalsOfGadget(key.Id) : usage.TotalsOfBike(key.Id));
    }

    private static List<int> IdsOf(IReadOnlyList<EquipmentKey> keys, EquipmentKind kind)
        => keys.Where(key => key.Kind == kind).Select(key => key.Id).Distinct().ToList();
}
