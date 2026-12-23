namespace Athlify.Api.Domain.Wahoo;

/// <summary>A Wahoo ride translated into the values of an activity.</summary>
public sealed record WahooRide(
    long WorkoutId,
    DateTime Date,
    string TypeKey,
    int Time,
    int? ElapsedTime,
    double Distance,
    double? ElevationGain,
    int? HeartRateAverage,
    double? Tss,
    string? Name,
    string? TimeZone);
