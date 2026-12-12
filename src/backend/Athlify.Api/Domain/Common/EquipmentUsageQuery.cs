using Microsoft.EntityFrameworkCore;
using Athlify.Model.Database;

namespace Athlify.Api.Domain.Common;

/// <summary>
/// Loads the activities that count towards the given bicycles and gadgets. It reads only the filtered sets, so
/// soft-deleted activities and other users' data never count.
/// </summary>
public sealed class EquipmentUsageQuery
{
    public async Task<EquipmentUsage> LoadAsync(
        AthlifyDbContext db,
        IReadOnlyCollection<int> bikeIds,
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
                    BikeIds = g.Bikes.Select(v => v.Id).ToList(),
                    g.PurchaseDate,
                    g.DeactivationDate,
                })
                .ToListAsync(cancellationToken);
        var mountingsByGadget = gadgets.ToDictionary(
            g => g.Id,
            g => new GadgetMounting(g.BikeIds, g.PurchaseDate, g.DeactivationDate));
        var countedBikeIds = bikeIds.Concat(gadgets.SelectMany(g => g.BikeIds)).Distinct().ToList();
        if (countedBikeIds.Count == 0 && gadgetIds.Count == 0)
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
            .Where(a => (a.BikeId != null && countedBikeIds.Contains(a.BikeId.Value))
                || a.Gadgets.Any(g => gadgetIds.Contains(g.Id)))
            .Select(a => new ActivityUsage(a.Date, a.Distance, a.BikeId, a.Gadgets.Select(g => g.Id).ToList()))
            .ToListAsync(cancellationToken);

        return new EquipmentUsage(activities, mountingsByGadget);
    }
}
