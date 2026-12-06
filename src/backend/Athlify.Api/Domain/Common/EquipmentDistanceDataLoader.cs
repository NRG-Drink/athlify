using Athlify.Api.Database;

namespace Athlify.Api.Domain.Common;

/// <summary>Identifies a piece of equipment across both tables, whose ids can be equal.</summary>
public readonly record struct EquipmentKey(EquipmentKind Kind, int Id)
{
    public static EquipmentKey Of(Equipment equipment) =>
        new(equipment is Gadgets.Gadget ? EquipmentKind.Gadget : EquipmentKind.Vehicle, equipment.Id);
}

/// <summary>The table a piece of equipment is stored in.</summary>
public enum EquipmentKind
{
    Vehicle,
    Gadget,
}

/// <summary>
/// Batches <c>totalDistance</c> of bicycles and gadgets as <see cref="EquipmentUsage"/> counts it. Each batch uses
/// its own scope and context, because the request's context may be in use by other resolvers or batches.
/// </summary>
public sealed class EquipmentDistanceDataLoader(
    IServiceScopeFactory scopes,
    EquipmentUsageQuery usageQuery,
    IBatchScheduler batchScheduler,
    DataLoaderOptions options)
    : BatchDataLoader<EquipmentKey, double>(batchScheduler, options)
{
    protected override async Task<IReadOnlyDictionary<EquipmentKey, double>> LoadBatchAsync(
        IReadOnlyList<EquipmentKey> keys,
        CancellationToken cancellationToken)
    {
        await using var scope = scopes.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        var vehicleIds = IdsOf(keys, EquipmentKind.Vehicle);
        var gadgetIds = IdsOf(keys, EquipmentKind.Gadget);
        var usage = await usageQuery.LoadAsync(db, vehicleIds, gadgetIds, null, cancellationToken);
        return keys.Distinct().ToDictionary(
            key => key,
            key => key.Kind == EquipmentKind.Gadget ? usage.DistanceOfGadget(key.Id) : usage.DistanceOfVehicle(key.Id));
    }

    private static List<int> IdsOf(IReadOnlyList<EquipmentKey> keys, EquipmentKind kind) =>
        keys.Where(key => key.Kind == kind).Select(key => key.Id).Distinct().ToList();
}
