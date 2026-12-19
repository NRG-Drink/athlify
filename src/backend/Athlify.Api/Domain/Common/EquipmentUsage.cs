namespace Athlify.Api.Domain.Common;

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
