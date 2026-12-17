using Athlify.Seed.Cli;
using Athlify.Seed.Core;

namespace Athlify.Seed.Tui;

/// <summary>The phrase an operator must type exactly before a destructive operation runs.</summary>
public sealed record DestructiveConfirmation(string Phrase)
{
    public static DestructiveConfirmation For(SeedOperationPlan plan) =>
        new(plan.Request.Verb == SeedVerb.Clear ? "CLEAR" : "RESET");

    public bool Accepts(string? input) => string.Equals(input?.Trim(), Phrase, StringComparison.Ordinal);
}
