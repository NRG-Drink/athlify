namespace Athlify.Api.Domain.Maintenance;

/// <summary>One page of the urgency order.</summary>
public sealed record MaintenancePage(
    IReadOnlyList<MaintenanceUrgency> Items,
    bool HasNextPage,
    bool HasPreviousPage);
