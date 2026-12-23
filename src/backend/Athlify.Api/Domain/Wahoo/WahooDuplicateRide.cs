namespace Athlify.Api.Domain.Wahoo;

/// <summary>A possible duplicate to decide.</summary>
public sealed record WahooDuplicateRide(WahooRideValues Ride, WahooMatch Match, bool Preselected);
