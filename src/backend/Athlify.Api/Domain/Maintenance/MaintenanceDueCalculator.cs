namespace Athlify.Api.Domain.Maintenance;

/// <summary>Decides how due a maintenance cycle is.</summary>
public sealed class MaintenanceDueCalculator
{
    /// <summary>Share of an interval from which a cycle is due soon.</summary>
    public const double DueSoonShare = 0.9;

    public DateOnly? FirstDayAfterService(DateOnly? lastServiceDate)
        => lastServiceDate?.AddDays(1);

    public MaintenanceProgress Evaluate(MaintenanceFacts facts, double distanceSinceService, DateOnly today)
    {
        var daysSinceService = DaysSince(facts.LastServiceDate ?? facts.PurchaseDate, today);
        var distanceShare = facts.IntervalDistance > 0 ? distanceSinceService / facts.IntervalDistance : null;
        var daysShare = facts.IntervalDays > 0 ? daysSinceService / (double?)facts.IntervalDays : null;
        var worstShare = new[] { distanceShare, daysShare }.Max();
        var status = facts.DeactivationDate <= today
            ? MaintenanceStatus.Inactive
            : StatusOfWorstShare(worstShare);
        return new MaintenanceProgress(distanceSinceService, daysSinceService, status, worstShare);
    }

    private static int? DaysSince(DateOnly? reference, DateOnly today)
        => reference is null ? null : Math.Max(0, today.DayNumber - reference.Value.DayNumber);

    private static MaintenanceStatus StatusOfWorstShare(double? worstShare)
        => worstShare switch
        {
            null => MaintenanceStatus.Unknown,
            >= 1 => MaintenanceStatus.Due,
            >= DueSoonShare => MaintenanceStatus.DueSoon,
            _ => MaintenanceStatus.Ok,
        };
}
