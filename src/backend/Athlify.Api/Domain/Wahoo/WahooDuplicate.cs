namespace Athlify.Api.Domain.Wahoo;

/// <summary>A Wahoo ride that looks like a manual activity.</summary>
public sealed record WahooDuplicate(WahooRide Ride, WahooCandidate Activity, bool Preselected);
