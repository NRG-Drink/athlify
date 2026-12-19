namespace Athlify.Api.Domain.Wahoo;

/// <summary>
/// A ride that looks like a manual activity. <c>Preselected</c> is true when the match is close enough to suggest
/// linking.
/// </summary>
public sealed record WahooDuplicate(WahooRide Ride, WahooCandidate Activity, bool Preselected);
