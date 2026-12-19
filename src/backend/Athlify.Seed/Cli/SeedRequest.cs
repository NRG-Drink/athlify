using Athlify.Seed.Core;

namespace Athlify.Seed.Cli;

/// <summary>A parsed command line.</summary>
public sealed record SeedRequest(
    SeedVerb Verb,
    IReadOnlyList<string> Areas,
    SeedSize Size,
    int Seed,
    DateOnly ReferenceDate,
    string User,
    string? Connection,
    bool Reset,
    bool Force,
    bool Yes,
    string? ConnectionName = null)
{
    public bool IsDestructive => Verb == SeedVerb.Clear || (Verb == SeedVerb.Seed && Reset);
}
