namespace Athlify.Api.Domain.Common;

/// <summary>The fields of an active activity that count towards the distance of a bicycle or gadget.</summary>
/// <param name="Date">Start in UTC.</param>
/// <param name="Distance">Kilometers.</param>
public sealed record ActivityUsage(DateTime Date, double Distance, int? VehicleId, IReadOnlyList<int> GadgetIds);

/// <summary>
/// The ridden distance of bicycles and gadgets. A gadget collects the activities that list it and the activities
/// of the bicycles it is mounted on, each activity once; the link has no mounting date, so the whole history of
/// those bicycles counts.
/// </summary>
public sealed class EquipmentUsage(
    IReadOnlyList<ActivityUsage> activities,
    IReadOnlyDictionary<int, IReadOnlyList<int>> vehicleIdsByGadget)
{
    public double DistanceOfVehicle(int vehicleId, DateTime? fromUtc = null) =>
        activities
            .Where(a => a.VehicleId == vehicleId && StartsFrom(a, fromUtc))
            .Sum(a => a.Distance);

    public double DistanceOfGadget(int gadgetId, DateTime? fromUtc = null)
    {
        var mountedOn = vehicleIdsByGadget.GetValueOrDefault(gadgetId) ?? [];
        return activities
            .Where(a => (a.GadgetIds.Contains(gadgetId) || a.VehicleId is { } vehicleId && mountedOn.Contains(vehicleId))
                && StartsFrom(a, fromUtc))
            .Sum(a => a.Distance);
    }

    private static bool StartsFrom(ActivityUsage activity, DateTime? fromUtc) =>
        fromUtc is null || activity.Date >= fromUtc.Value;
}
