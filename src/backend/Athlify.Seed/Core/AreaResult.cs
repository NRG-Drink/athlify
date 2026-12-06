namespace Athlify.Seed.Core;

/// <summary>What happened to one area.</summary>
public enum AreaAction
{
    Seeded,
    Skipped,
    Cleared,
    Counted,
}

/// <summary>The outcome for one area: rows written, removed, found or left in place.</summary>
public sealed record AreaResult(string Area, AreaAction Action, int Rows);
