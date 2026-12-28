namespace Athlify.Api.Domain.Equipment;

/// <summary>Kilometers ridden after the given number of service starts.</summary>
public readonly record struct PeriodDistance(int Period, double Distance);
