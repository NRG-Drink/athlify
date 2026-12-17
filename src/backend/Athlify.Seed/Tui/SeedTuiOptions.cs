namespace Athlify.Seed.Tui;

/// <summary>Options supplied when an operator starts the interactive seed tool.</summary>
public sealed record SeedTuiOptions(string User, string? ConnectionName = null);
