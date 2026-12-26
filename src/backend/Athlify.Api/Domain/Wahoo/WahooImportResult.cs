namespace Athlify.Api.Domain.Wahoo;

/// <summary>What an import did; <c>SingleRide</c> is set when exactly one ride was imported.</summary>
public sealed record WahooImportResult(
    int ImportedCount,
    double ImportedDistance,
    int LinkedCount,
    int WaitingCount,
    int SkippedCount,
    int StaleCount,
    WahooRideValues? SingleRide);
