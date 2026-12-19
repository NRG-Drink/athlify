namespace Athlify.Api.Domain.Common;

/// <summary>The distance and moving time collected by a piece of equipment.</summary>
/// <param name="Distance">Kilometers.</param>
/// <param name="Time">Moving time in seconds.</param>
public readonly record struct EquipmentTotals(double Distance, long Time);
