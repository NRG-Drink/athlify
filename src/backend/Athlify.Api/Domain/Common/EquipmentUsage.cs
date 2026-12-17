namespace Athlify.Api.Domain.Common;

/// <summary>The fields of an active activity that count towards the totals of a bicycle or gadget.</summary>
/// <param name="Date">Start in UTC.</param>
/// <param name="Distance">Kilometers.</param>
/// <param name="Time">Moving time in seconds.</param>
public sealed record ActivityUsage(DateTime Date, double Distance, int Time, int? BikeId, IReadOnlyList<int> GadgetIds);

/// <summary>The distance and moving time collected by a piece of equipment.</summary>
/// <param name="Distance">Kilometers.</param>
/// <param name="Time">Moving time in seconds.</param>
public readonly record struct EquipmentTotals(double Distance, long Time);

/// <summary>
/// The totals of bicycles and gadgets. A bicycle or gadget collects exactly the activities that link to it; mounting
/// a gadget on a bicycle changes no total.
/// </summary>
public sealed class EquipmentUsage(IReadOnlyList<ActivityUsage> activities)
{
    public double DistanceOfBike(int bikeId, DateOnly? from = null) => TotalsOfBike(bikeId, from).Distance;

    public double DistanceOfGadget(int gadgetId, DateOnly? from = null) => TotalsOfGadget(gadgetId, from).Distance;

    public EquipmentTotals TotalsOfBike(int bikeId, DateOnly? from = null)
        => Sum(activities.Where(a => a.BikeId == bikeId && IsFrom(a, from)));

    public EquipmentTotals TotalsOfGadget(int gadgetId, DateOnly? from = null)
        => Sum(activities.Where(a => a.GadgetIds.Contains(gadgetId) && IsFrom(a, from)));

    private static EquipmentTotals Sum(IEnumerable<ActivityUsage> counted)
    {
        var list = counted.ToList();
        return new EquipmentTotals(list.Sum(a => a.Distance), list.Sum(a => (long)a.Time));
    }

    private static bool IsFrom(ActivityUsage activity, DateOnly? first)
        => first is not { } firstDay || DateOnly.FromDateTime(activity.Date) >= firstDay;
}
