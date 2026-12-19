namespace Athlify.Api.Domain.Wahoo;

/// <summary>The recorded values of a workout, in Wahoo's units (seconds and meters).</summary>
public sealed record WahooWorkoutSummary(
    double? MovingSeconds,
    double? ElapsedSeconds,
    double? DistanceMeters,
    double? AscentMeters,
    double? HeartRateAverage,
    double? Tss,
    string? TimeZone);
