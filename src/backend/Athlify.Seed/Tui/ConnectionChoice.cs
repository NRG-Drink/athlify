namespace Athlify.Seed.Tui;

/// <summary>One connection that the interactive tool offers.</summary>
/// <param name="Name">The name in the settings file, or <c>null</c> for the environment variable.</param>
public sealed record ConnectionChoice(string? Name)
{
    /// <summary>The label of the connection from the environment variable.</summary>
    public const string EnvironmentLabel = "environment";

    /// <summary>The text on the screen.</summary>
    public string Label => Name ?? EnvironmentLabel;
}
