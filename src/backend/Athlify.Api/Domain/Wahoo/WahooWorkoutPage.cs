namespace Athlify.Api.Domain.Wahoo;

/// <summary>One page of a user's workouts, newest first; <c>Total</c> counts all of them.</summary>
public sealed record WahooWorkoutPage(IReadOnlyList<WahooWorkout> Workouts, int Total);
