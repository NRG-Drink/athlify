using Athlify.Api.Domain.Equipment;
using Athlify.Model.Database;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Events;

/// <summary>Batches the equipment of Events across both tables.</summary>
public sealed class EventEquipmentDataLoader(
    IServiceScopeFactory scopes,
    IBatchScheduler batchScheduler,
    DataLoaderOptions options)
    : BatchDataLoader<EquipmentKey, Athlify.Model.Common.Equipment>(batchScheduler, options)
{
    protected override async Task<IReadOnlyDictionary<EquipmentKey, Athlify.Model.Common.Equipment>> LoadBatchAsync(
        IReadOnlyList<EquipmentKey> keys,
        CancellationToken cancellationToken)
    {
        await using var scope = scopes.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        var bikeIds = IdsOf(keys, EquipmentKind.Bike);
        var gadgetIds = IdsOf(keys, EquipmentKind.Gadget);
        var bikes = await db.Bikes.AsNoTracking().Where(b => bikeIds.Contains(b.Id)).ToListAsync(cancellationToken);
        var gadgets = await db.Gadgets.AsNoTracking().Where(g => gadgetIds.Contains(g.Id)).ToListAsync(cancellationToken);
        return bikes.Cast<Athlify.Model.Common.Equipment>()
            .Concat(gadgets)
            .ToDictionary(EquipmentKey.Of);
    }

    private static List<int> IdsOf(IReadOnlyList<EquipmentKey> keys, EquipmentKind kind)
        => [.. keys.Where(key => key.Kind == kind).Select(key => key.Id).Distinct()];
}
