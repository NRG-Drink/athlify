namespace Athlify.Api.Domain.Vehicles;

/// <summary>What the calculator needs of a maintenance cycle and of its bicycle or gadget.</summary>
public sealed record MaintenanceFacts(
    double? IntervalDistance,
    int? IntervalDays,
    DateOnly? LastServiceDate,
    DateOnly? PurchaseDate,
    DateOnly? DeactivationDate);

/// <summary>The calculated state of one maintenance cycle; never stored.</summary>
/// <param name="DistanceSinceService">Kilometers ridden after the day of the last service.</param>
/// <param name="DaysSinceService">Days since the last service or purchase; empty when neither date is known.</param>
public sealed record MaintenanceProgress(double DistanceSinceService, int? DaysSinceService, MaintenanceStatus Status);

/// <summary>Decides how due a maintenance cycle is.</summary>
public sealed class MaintenanceDueCalculator
{
    /// <summary>Share of an interval from which a cycle is due soon.</summary>
    public const double DueSoonShare = 0.9;

    public DateTime? ServiceStartUtc(DateOnly? lastServiceDate) =>
        lastServiceDate?.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);

    public MaintenanceProgress Evaluate(MaintenanceFacts facts, double distanceSinceService, DateOnly today)
    {
        var daysSinceService = DaysSince(facts.LastServiceDate ?? facts.PurchaseDate, today);
        double? distanceShare = facts.IntervalDistance > 0 ? distanceSinceService / facts.IntervalDistance : null;
        double? daysShare = facts.IntervalDays > 0 ? daysSinceService / (double?)facts.IntervalDays : null;
        var status = facts.DeactivationDate <= today
            ? MaintenanceStatus.Inactive
            : StatusOfWorstShare(new[] { distanceShare, daysShare }.Max());
        return new MaintenanceProgress(distanceSinceService, daysSinceService, status);
    }

    private static int? DaysSince(DateOnly? reference, DateOnly today) =>
        reference is null ? null : Math.Max(0, today.DayNumber - reference.Value.DayNumber);

    private static MaintenanceStatus StatusOfWorstShare(double? worstShare) => worstShare switch
    {
        null => MaintenanceStatus.Unknown,
        >= 1 => MaintenanceStatus.Due,
        >= DueSoonShare => MaintenanceStatus.DueSoon,
        _ => MaintenanceStatus.Ok,
    };
}
