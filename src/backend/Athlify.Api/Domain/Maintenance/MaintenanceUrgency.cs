namespace Athlify.Api.Domain.Maintenance;

/// <summary>What places a maintenance cycle in the urgency order.</summary>
public sealed record MaintenanceUrgency(MaintenanceStatus Status, double? WorstShare, string Name, int Id);
