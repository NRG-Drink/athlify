using Athlify.Api.Database;
using Athlify.Api.Domain.Common;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Vehicles;

/// <summary>
/// Batches the calculated fields of maintenance cycles by cycle id, so the resolvers need nothing of the parent but
/// its id. Each batch uses its own scope and context, because the request's context may be in use by other
/// resolvers or batches.
/// </summary>
public sealed class MaintenanceProgressDataLoader(
    IServiceScopeFactory scopes,
    EquipmentUsageQuery usageQuery,
    MaintenanceDueCalculator calculator,
    TimeProvider timeProvider,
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
        var cycles = await db.MaintenanceCycles
            .AsNoTracking()
            .Where(c => keys.Contains(c.Id))
            .Select(c => new
            {
                c.Id,
                c.VehicleId,
                c.GadgetId,
                Facts = new MaintenanceFacts(
                    c.IntervalDistance,
                    c.IntervalDays,
                    c.LastServiceDate,
                    c.Vehicle != null ? c.Vehicle.PurchaseDate : c.Gadget!.PurchaseDate,
                    c.Vehicle != null ? c.Vehicle.DeactivationDate : c.Gadget!.DeactivationDate),
            })
            .ToListAsync(cancellationToken);

        var usage = await usageQuery.LoadAsync(
            db,
            cycles.Select(c => c.VehicleId).OfType<int>().ToList(),
            cycles.Select(c => c.GadgetId).OfType<int>().ToList(),
            cancellationToken);
        var today = timeProvider.UtcToday();

        return cycles.ToDictionary(c => c.Id, c =>
        {
            var serviceStart = calculator.FirstDayAfterService(c.Facts.LastServiceDate);
            var distance = c.VehicleId is { } vehicleId
                ? usage.DistanceOfVehicle(vehicleId, serviceStart)
                : usage.DistanceOfGadget(c.GadgetId!.Value, serviceStart);
            return calculator.Evaluate(c.Facts, distance, today);
        });
    }
}
