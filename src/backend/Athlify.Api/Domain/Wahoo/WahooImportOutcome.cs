namespace Athlify.Api.Domain.Wahoo;

/// <summary>What an import did.</summary>
public sealed record WahooImportOutcome(
    IReadOnlyList<WahooRide> Imported,
    int LinkedCount,
    int WaitingCount,
    int SkippedCount,
    int StaleCount);
