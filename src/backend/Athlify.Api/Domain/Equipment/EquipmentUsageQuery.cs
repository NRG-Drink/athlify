using Athlify.Model.Database;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Equipment;

/// <summary>Sums the activities linked to the given equipment in the database.</summary>
public sealed class EquipmentUsageQuery
{
    public async Task<EquipmentUsage> LoadAsync(
        AthlifyDbContext db,
        IReadOnlyCollection<int> bikeIds,
        IReadOnlyCollection<int> gadgetIds,
        CancellationToken cancellationToken)
    {
        var counted = db.Activities.AsNoTracking();
        var bikes = bikeIds.Count == 0
            ? []
            : await counted
                .Where(a => a.BikeId != null && bikeIds.Contains(a.BikeId.Value))
                .GroupBy(a => a.BikeId!.Value)
                .Select(rides => new
                {
                    Id = rides.Key,
                    Distance = rides.Sum(a => a.Distance),
                    Time = rides.Sum(a => (long)a.Time),
                })
                .ToDictionaryAsync(
                    sum => sum.Id, sum => new EquipmentTotals(sum.Distance, sum.Time), cancellationToken);

        var gadgets = gadgetIds.Count == 0
            ? []
            : await counted
                .SelectMany(a => a.Gadgets, (a, g) => new { GadgetId = g.Id, a.Distance, a.Time })
                .Where(ride => gadgetIds.Contains(ride.GadgetId))
                .GroupBy(ride => ride.GadgetId)
                .Select(rides => new
                {
                    Id = rides.Key,
                    Distance = rides.Sum(a => a.Distance),
                    Time = rides.Sum(a => (long)a.Time),
                })
                .ToDictionaryAsync(
                    sum => sum.Id, sum => new EquipmentTotals(sum.Distance, sum.Time), cancellationToken);

        return new EquipmentUsage(bikes, gadgets);
    }

    public async Task<ServiceDistances> LoadServiceDistancesAsync(
        AthlifyDbContext db,
        IReadOnlyCollection<int> bikeIds,
        IReadOnlyCollection<int> gadgetIds,
        IReadOnlyCollection<DateOnly?> serviceStarts,
        CancellationToken cancellationToken)
    {
        var starts = serviceStarts.OfType<DateOnly>().Distinct().Order().ToList();
        var counted = db.Activities.AsNoTracking();
        if (starts.Count > 0 && !serviceStarts.Contains(null))
        {
            var earliest = StartOfDay(starts[0]);
            counted = counted.Where(a => a.Date >= earliest);
        }

        var bikeRides = counted
            .Where(a => a.BikeId != null && bikeIds.Contains(a.BikeId.Value))
            .Select(a => new Ride { EquipmentId = a.BikeId!.Value, Date = a.Date, Distance = a.Distance, Period = 0 });
        var gadgetRides = counted
            .SelectMany(a => a.Gadgets, (a, g) => new Ride { EquipmentId = g.Id, Date = a.Date, Distance = a.Distance, Period = 0 })
            .Where(ride => gadgetIds.Contains(ride.EquipmentId));

        return new ServiceDistances(
            starts,
            await SumByPeriodAsync(bikeRides, bikeIds, starts, cancellationToken),
            await SumByPeriodAsync(gadgetRides, gadgetIds, starts, cancellationToken));
    }

    private async Task<ILookup<int, PeriodDistance>> SumByPeriodAsync(
        IQueryable<Ride> rides,
        IReadOnlyCollection<int> equipmentIds,
        IReadOnlyList<DateOnly> starts,
        CancellationToken cancellationToken)
    {
        if (equipmentIds.Count == 0)
        {
            return Array.Empty<PeriodDistance>().ToLookup(_ => 0);
        }

        for (var index = 0; index < starts.Count; index++)
        {
            var start = StartOfDay(starts[index]);
            var period = index + 1;
            rides = rides.Select(ride => new Ride
            {
                EquipmentId = ride.EquipmentId,
                Date = ride.Date,
                Distance = ride.Distance,
                Period = ride.Date >= start ? period : ride.Period,
            });
        }

        var sums = await rides
            .GroupBy(ride => new { ride.EquipmentId, ride.Period })
            .Select(group => new { group.Key.EquipmentId, group.Key.Period, Distance = group.Sum(ride => ride.Distance) })
            .ToListAsync(cancellationToken);

        return sums.ToLookup(sum => sum.EquipmentId, sum => new PeriodDistance(sum.Period, sum.Distance));
    }

    private DateTime StartOfDay(DateOnly day) => day.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);

    private sealed class Ride
    {
        public int EquipmentId { get; init; }

        public DateTime Date { get; init; }

        public double Distance { get; init; }

        /// <summary>How many service starts lie on or before <see cref="Date"/>.</summary>
        public int Period { get; init; }
    }
}
