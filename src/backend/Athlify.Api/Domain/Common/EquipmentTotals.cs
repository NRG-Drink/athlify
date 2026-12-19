namespace Athlify.Api.Domain.Common;

/// <summary>Distance (kilometers) and moving time (seconds) of a piece of equipment.</summary>
public readonly record struct EquipmentTotals(double Distance, long Time);
