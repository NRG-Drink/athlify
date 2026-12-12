using Athlify.Seed.Safety;

namespace Athlify.Seed.Core;

/// <summary>The sanitized target and per-area outcomes of one seed operation.</summary>
public sealed record SeedOperationResult(
    DatabaseTarget Target,
    string User,
    IReadOnlyList<string> ResolvedAreas,
    IReadOnlyList<AreaResult> Results);
