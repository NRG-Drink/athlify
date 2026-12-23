namespace Athlify.Api.Domain.Wahoo;

/// <summary>The user's choice for one Wahoo ride.</summary>
public sealed record WahooDecision(long WorkoutId, WahooDecisionAction Action, int? ActivityId, int? TypeId);
