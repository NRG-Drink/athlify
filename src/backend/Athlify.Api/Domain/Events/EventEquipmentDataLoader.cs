using Athlify.Api.Domain.Common;
using Microsoft.EntityFrameworkCore;
using Athlify.Model.Bikes;
using Athlify.Model.Common;
using Athlify.Model.Database;
using Athlify.Model.Gadgets;

namespace Athlify.Api.Domain.Events;

/// <summary>
/// Batches the equipment of the Events of a page across both tables. Each batch uses its own scope and context,
/// because the request's context may be in use by other resolvers or batches.
/// </summary>
public sealed class EventEquipmentDataLoader(
    IServiceScopeFactory scopes,
    IBatchScheduler batchScheduler,
    DataLoaderOptions options)
    : BatchDataLoader<EquipmentKey, Equipment>(batchScheduler, options)
{
    protected override async Task<IReadOnlyDictionary<EquipmentKey, Equipment>> LoadBatchAsync(
        IReadOnlyList<EquipmentKey> keys,
        CancellationToken cancellationToken)
    {
        await using var scope = scopes.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        var bikeIds = IdsOf(keys, EquipmentKind.Bike);
        var gadgetIds = IdsOf(keys, EquipmentKind.Gadget);
        var bikes = await db.Bikes.AsNoTracking().Where(b => bikeIds.Contains(b.Id)).ToListAsync(cancellationToken);
        var gadgets = await db.Gadgets.AsNoTracking().Where(g => gadgetIds.Contains(g.Id)).ToListAsync(cancellationToken);
        return bikes.Cast<Equipment>()
            .Concat(gadgets)
            .ToDictionary(EquipmentKey.Of);
    }

    private static List<int> IdsOf(IReadOnlyList<EquipmentKey> keys, EquipmentKind kind) =>
        keys.Where(key => key.Kind == kind).Select(key => key.Id).Distinct().ToList();
}
