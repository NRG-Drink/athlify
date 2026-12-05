namespace Athlify.Api.Domain.Common;

/// <summary>The fields of an active activity that count towards the distance of a bicycle or gadget.</summary>
/// <param name="Date">Start in UTC.</param>
/// <param name="Distance">Kilometers.</param>
public sealed record ActivityUsage(DateTime Date, double Distance, int? VehicleId, IReadOnlyList<int> GadgetIds);

/// <summary>The bicycles a gadget is mounted on and the days their rides count for it; a missing day is open.</summary>
public sealed record GadgetMounting(IReadOnlyList<int> VehicleIds, DateOnly? PurchaseDate, DateOnly? DeactivationDate);

/// <summary>
/// The ridden distance of bicycles and gadgets. A gadget collects the activities that list it and the activities
/// of the bicycles it is mounted on from its purchase to its deactivation day, each activity once. The link has no
/// mounting date, so a moved gadget takes on the other bicycle's rides of that period.
/// </summary>
public sealed class EquipmentUsage(
    IReadOnlyList<ActivityUsage> activities,
    IReadOnlyDictionary<int, GadgetMounting> mountingsByGadget)
{
    public double DistanceOfVehicle(int vehicleId, DateOnly? from = null) =>
        activities
            .Where(a => a.VehicleId == vehicleId && IsWithin(a, from, null))
            .Sum(a => a.Distance);

    public double DistanceOfGadget(int gadgetId, DateOnly? from = null)
    {
        var mounting = mountingsByGadget.GetValueOrDefault(gadgetId);
        return activities
            .Where(a => (a.GadgetIds.Contains(gadgetId) || RiddenWhileMounted(a, mounting)) && IsWithin(a, from, null))
            .Sum(a => a.Distance);
    }

    private static bool RiddenWhileMounted(ActivityUsage activity, GadgetMounting? mounting) =>
        mounting is not null
        && activity.VehicleId is { } vehicleId
        && mounting.VehicleIds.Contains(vehicleId)
        && IsWithin(activity, mounting.PurchaseDate, mounting.DeactivationDate);

    private static bool IsWithin(ActivityUsage activity, DateOnly? first, DateOnly? last)
    {
        var day = DateOnly.FromDateTime(activity.Date);
        return (first is not { } firstDay || day >= firstDay) && (last is not { } lastDay || day <= lastDay);
    }
}
