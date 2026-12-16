namespace Athlify.Api.Domain.Maintenance;

/// <summary>How due a maintenance cycle is; the worst interval that can be evaluated decides.</summary>
public enum MaintenanceStatus
{
    /// <summary>Less than <see cref="MaintenanceDueCalculator.DueSoonShare"/> of every evaluated interval is used.</summary>
    Ok,

    /// <summary>At least <see cref="MaintenanceDueCalculator.DueSoonShare"/> of an interval is used.</summary>
    DueSoon,

    /// <summary>An interval is used up completely.</summary>
    Due,

    /// <summary>No interval can be evaluated, for example a day interval without any reference date.</summary>
    Unknown,

    /// <summary>The bicycle or gadget is deactivated, so the cycle is no longer evaluated.</summary>
    Inactive,
}
