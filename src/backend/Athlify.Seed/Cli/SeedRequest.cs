using Athlify.Seed.Core;

namespace Athlify.Seed.Cli;

/// <summary>The command that the operator typed.</summary>
public enum SeedVerb
{
    Seed,
    Clear,
    Status,
}

/// <summary>A parsed command line.</summary>
/// <param name="Areas">The area, profile or alias names; empty means all for <c>seed</c>.</param>
/// <param name="Connection">The connection string from <c>--connection</c>, or <c>null</c> to read the environment.</param>
/// <param name="Force">Allows a target that is not a local development database.</param>
/// <param name="Yes">Skips the confirmation of destructive commands.</param>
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
    bool Yes)
{
    public bool IsDestructive => Verb == SeedVerb.Clear || (Verb == SeedVerb.Seed && Reset);
}
