namespace Athlify.Api.Domain.Wahoo;

/// <summary>A workout as Wahoo lists it; a planned one has no summary.</summary>
public sealed record WahooWorkout(long Id, DateTime Starts, int TypeId, string? Name, WahooWorkoutSummary? Summary);
