namespace Athlify.Api.Domain.Wahoo;

/// <summary>A manual activity a Wahoo ride may be the same as.</summary>
public sealed record WahooCandidate(int ActivityId, DateTime Date, int Time, double Distance);
