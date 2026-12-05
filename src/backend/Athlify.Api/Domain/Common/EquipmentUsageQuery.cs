using Athlify.Api.Database;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Common;

/// <summary>
/// Loads the activities that count towards the given bicycles and gadgets. It reads only the filtered sets, so
/// soft-deleted activities and other users' data never count.
/// </summary>
public sealed class EquipmentUsageQuery
{
    public async Task<EquipmentUsage> LoadAsync(
        AthlifyDbContext db,
        IReadOnlyCollection<int> vehicleIds,
        IReadOnlyCollection<int> gadgetIds,
        DateOnly? from,
        CancellationToken cancellationToken)
    {
        var gadgets = gadgetIds.Count == 0
            ? []
            : await db.Gadgets
                .AsNoTracking()
                .Where(g => gadgetIds.Contains(g.Id))
                .Select(g => new
                {
                    g.Id,
                    VehicleIds = g.Vehicles.Select(v => v.Id).ToList(),
                    g.PurchaseDate,
                    g.DeactivationDate,
                })
                .ToListAsync(cancellationToken);
        var mountingsByGadget = gadgets.ToDictionary(
            g => g.Id,
            g => new GadgetMounting(g.VehicleIds, g.PurchaseDate, g.DeactivationDate));
        var countedVehicleIds = vehicleIds.Concat(gadgets.SelectMany(g => g.VehicleIds)).Distinct().ToList();
        if (countedVehicleIds.Count == 0 && gadgetIds.Count == 0)
        {
            return new EquipmentUsage([], mountingsByGadget);
        }

        var counted = db.Activities.AsNoTracking();
        if (from is { } firstDay)
        {
            var start = firstDay.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
            counted = counted.Where(a => a.Date >= start);
        }

        var activities = await counted
            .Where(a => (a.VehicleId != null && countedVehicleIds.Contains(a.VehicleId.Value))
                || a.Gadgets.Any(g => gadgetIds.Contains(g.Id)))
            .Select(a => new ActivityUsage(a.Date, a.Distance, a.VehicleId, a.Gadgets.Select(g => g.Id).ToList()))
            .ToListAsync(cancellationToken);

        return new EquipmentUsage(activities, mountingsByGadget);
    }
}
