using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.Equipment;
using Athlify.Model.Bikes;
using Athlify.Model.Database;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Maintenance;

/// <summary>Calculates the progress of maintenance cycles by cycle id.</summary>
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

        var distances = await usageQuery.LoadServiceDistancesAsync(
            db,
            cycles.Select(c => c.BikeId).OfType<int>().Distinct().ToList(),
            cycles.Select(c => c.GadgetId).OfType<int>().Distinct().ToList(),
            cycles.Select(c => calculator.FirstDayAfterService(c.Facts.LastServiceDate)).ToList(),
            cancellationToken);
        var today = timeProvider.UtcToday();

        return cycles.ToDictionary(c => c.Id, c =>
        {
            var serviceStart = calculator.FirstDayAfterService(c.Facts.LastServiceDate);
            var distance = c.BikeId is { } bikeId
                ? distances.OfBike(bikeId, serviceStart)
                : distances.OfGadget(c.GadgetId!.Value, serviceStart);
            return calculator.Evaluate(c.Facts, distance, today);
        });
    }
}
