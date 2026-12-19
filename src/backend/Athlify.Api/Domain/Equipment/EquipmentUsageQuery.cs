using Athlify.Api.Domain.Activities;
using Athlify.Model.Database;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Equipment;

/// <summary>Loads the activities linked to the given equipment.</summary>
public sealed class EquipmentUsageQuery
{
    public async Task<EquipmentUsage> LoadAsync(
        AthlifyDbContext db,
        IReadOnlyCollection<int> bikeIds,
        IReadOnlyCollection<int> gadgetIds,
        DateOnly? from,
        CancellationToken cancellationToken)
    {
        if (bikeIds.Count == 0 && gadgetIds.Count == 0)
        {
            return new EquipmentUsage([]);
        }

        var counted = db.Activities.AsNoTracking();
        if (from is { } firstDay)
        {
            var start = firstDay.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
            counted = counted.Where(a => a.Date >= start);
        }

        var activities = await counted
            .Where(a => (a.BikeId != null && bikeIds.Contains(a.BikeId.Value))
                || a.Gadgets.Any(g => gadgetIds.Contains(g.Id)))
            .Select(a => new ActivityUsage(a.Date, a.Distance, a.Time, a.BikeId, a.Gadgets.Select(g => g.Id).ToList()))
            .ToListAsync(cancellationToken);

        return new EquipmentUsage(activities);
    }
}
