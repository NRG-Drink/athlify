namespace Athlify.Seed.Core;

/// <summary>The number of rows and the time span per area for one <see cref="SeedSize"/>.</summary>
public sealed record SeedVolumes(
    int Activities,
    int ActivityYears,
    int Merges,
    int OriginalsPerMerge,
    int MergeYears,
    int BodyStats,
    int Events,
    int Bikes,
    int Gadgets,
    int Assignments)
{
    public static SeedVolumes For(SeedSize size)
        => size switch
        {
            SeedSize.Small => new SeedVolumes(60, 1, 2, 2, 1, 40, 5, 2, 2, 10),
            SeedSize.Large => new SeedVolumes(2000, 8, 15, 3, 4, 2000, 60, 5, 10, 150),
            _ => new SeedVolumes(720, 6, 5, 3, 2, 400, 20, 3, 5, 40),
        };
}
