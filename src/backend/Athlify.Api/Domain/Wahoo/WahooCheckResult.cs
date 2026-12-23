namespace Athlify.Api.Domain.Wahoo;

/// <summary>Result of a connection check with the status as it is afterwards.</summary>
public sealed record WahooCheckResult(WahooCheckOutcome Outcome, WahooStatus Status);
