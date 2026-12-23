namespace Athlify.Api.Domain.Wahoo;

/// <summary>What a synchronization would do.</summary>
public sealed record WahooPreview(
    int NewRideCount,
    double NewRideDistance,
    IReadOnlyList<WahooDuplicateRide> Duplicates,
    int SkippedCount);
