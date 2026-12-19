namespace Athlify.Api.Domain.Maintenance;

/// <summary>What the calculator needs of a maintenance cycle and of its bicycle or gadget.</summary>
public sealed record MaintenanceFacts(
    double? IntervalDistance,
    int? IntervalDays,
    DateOnly? LastServiceDate,
    DateOnly? PurchaseDate,
    DateOnly? DeactivationDate);
