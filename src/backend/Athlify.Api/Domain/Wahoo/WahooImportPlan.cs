namespace Athlify.Api.Domain.Wahoo;

/// <summary>What a Wahoo synchronization would import, ask about or skip.</summary>
public sealed record WahooImportPlan(
    IReadOnlyList<WahooRide> NewRides,
    IReadOnlyList<WahooDuplicate> Duplicates,
    int SkippedCount)
{
    public bool IsEmpty => NewRides.Count == 0 && Duplicates.Count == 0;
}
