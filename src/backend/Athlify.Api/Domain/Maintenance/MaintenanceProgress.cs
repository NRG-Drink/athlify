namespace Athlify.Api.Domain.Maintenance;

/// <summary>Calculated, never stored state of one maintenance cycle.</summary>
public sealed record MaintenanceProgress(
    double DistanceSinceService,
    int? DaysSinceService,
    MaintenanceStatus Status,
    double? WorstShare);
