using Athlify.Api.Domain.Common;
using Microsoft.EntityFrameworkCore;
using Athlify.Model.Bikes;
using Athlify.Model.Database;
using Athlify.Model.Gadgets;

namespace Athlify.Api.Domain.Maintenance;

/// <summary>
/// Calculates the progress of the selected maintenance cycles by cycle id. It reads only the rides since the earliest
/// last service of the selection, or all of them when a cycle was never serviced.
/// </summary>
public sealed class MaintenanceProgressQuery(
    EquipmentUsageQuery usageQuery,
    MaintenanceDueCalculator calculator,
    TimeProvider timeProvider)
{
    public async Task<IReadOnlyDictionary<int, MaintenanceProgress>> LoadAsync(
        AthlifyDbContext db,
        IQueryable<MaintenanceCycle> selection,
        CancellationToken cancellationToken)
    {
        var cycles = await selection
            .AsNoTracking()
            .Select(c => new
            {
                c.Id,
                c.BikeId,
                c.GadgetId,
                Facts = new MaintenanceFacts(
                    c.IntervalDistance,
                    c.IntervalDays,
                    c.LastServiceDate,
                    c.Bike != null ? c.Bike.PurchaseDate : c.Gadget!.PurchaseDate,
                    c.Bike != null ? c.Bike.DeactivationDate : c.Gadget!.DeactivationDate),
            })
            .ToListAsync(cancellationToken);

        var earliestServiceStart = cycles.Any(c => c.Facts.LastServiceDate is null)
            ? null
            : cycles.Min(c => calculator.FirstDayAfterService(c.Facts.LastServiceDate));
        var usage = await usageQuery.LoadAsync(
            db,
            cycles.Select(c => c.BikeId).OfType<int>().ToList(),
            cycles.Select(c => c.GadgetId).OfType<int>().ToList(),
            earliestServiceStart,
            cancellationToken);
        var today = timeProvider.UtcToday();

        return cycles.ToDictionary(c => c.Id, c =>
        {
            var serviceStart = calculator.FirstDayAfterService(c.Facts.LastServiceDate);
            var distance = c.BikeId is { } bikeId
                ? usage.DistanceOfBike(bikeId, serviceStart)
                : usage.DistanceOfGadget(c.GadgetId!.Value, serviceStart);
            return calculator.Evaluate(c.Facts, distance, today);
        });
    }
}
