using Athlify.Model.Activities;

namespace Athlify.Api.Domain.Wahoo;

/// <summary>The values of a Wahoo ride; the Wahoo id travels as a string.</summary>
public sealed record WahooRideValues(
    string WahooWorkoutId,
    DateTime Date,
    ActivityType? Type,
    int Time,
    double Distance,
    double? ElevationGain,
    string? Name);
