namespace Athlify.Api.Domain.Wahoo;

/// <summary>
/// The user's choice for one ride. <c>ActivityId</c> names the activity to link, <c>TypeId</c> overrides the type of
/// an imported ride.
/// </summary>
public sealed record WahooDecision(long WorkoutId, WahooDecisionAction Action, int? ActivityId, int? TypeId);
