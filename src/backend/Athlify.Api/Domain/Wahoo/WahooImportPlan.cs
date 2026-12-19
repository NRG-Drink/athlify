namespace Athlify.Api.Domain.Wahoo;

/// <summary>
/// What a synchronization would do: rides to import, rides to decide and the number of unusable ones.
/// </summary>
public sealed record WahooImportPlan(
    IReadOnlyList<WahooRide> NewRides,
    IReadOnlyList<WahooDuplicate> Duplicates,
    int SkippedCount)
{
    public bool IsEmpty => NewRides.Count == 0 && Duplicates.Count == 0;
}
