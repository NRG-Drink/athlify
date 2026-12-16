namespace Athlify.Api.Domain.Maintenance;

/// <summary>The calculated state of one maintenance cycle; never stored.</summary>
/// <param name="DistanceSinceService">Kilometers ridden after the day of the last service.</param>
/// <param name="DaysSinceService">Days since the last service or purchase; empty when neither date is known.</param>
public sealed record MaintenanceProgress(
    double DistanceSinceService,
    int? DaysSinceService,
    MaintenanceStatus Status);
