namespace Athlify.Seed.Tui;

/// <summary>A connection offered by the interactive tool; <c>null</c> means the environment variable.</summary>
public sealed record ConnectionChoice(string? Name)
{
    /// <summary>The label of the connection from the environment variable.</summary>
    public const string EnvironmentLabel = "environment";

    /// <summary>The text on the screen.</summary>
    public string Label => Name ?? EnvironmentLabel;
}
