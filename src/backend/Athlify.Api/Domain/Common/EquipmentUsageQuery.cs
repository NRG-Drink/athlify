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
        CancellationToken cancellationToken)
    {
        var mountings = gadgetIds.Count == 0
            ? []
            : await db.Gadgets
                .AsNoTracking()
                .Where(g => gadgetIds.Contains(g.Id))
                .Select(g => new { g.Id, VehicleIds = g.Vehicles.Select(v => v.Id).ToList() })
                .ToListAsync(cancellationToken);
        var vehicleIdsByGadget = mountings.ToDictionary(m => m.Id, IReadOnlyList<int> (m) => m.VehicleIds);
        var countedVehicleIds = vehicleIds.Concat(mountings.SelectMany(m => m.VehicleIds)).Distinct().ToList();
        if (countedVehicleIds.Count == 0 && gadgetIds.Count == 0)
        {
            return new EquipmentUsage([], vehicleIdsByGadget);
        }

        var activities = await db.Activities
            .AsNoTracking()
            .Where(a => (a.VehicleId != null && countedVehicleIds.Contains(a.VehicleId.Value))
                || a.Gadgets.Any(g => gadgetIds.Contains(g.Id)))
            .Select(a => new ActivityUsage(a.Date, a.Distance, a.VehicleId, a.Gadgets.Select(g => g.Id).ToList()))
            .ToListAsync(cancellationToken);

        return new EquipmentUsage(activities, vehicleIdsByGadget);
    }
}
