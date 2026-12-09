using Athlify.Seed.Core;

namespace Athlify.Seed.Tui;

/// <summary>One connection that the interactive tool offers.</summary>
/// <param name="Label">The text on the screen.</param>
/// <param name="Name">The name in the settings file, or <c>null</c> for the environment variable.</param>
public sealed record ConnectionChoice(string Label, string? Name);

/// <summary>The connections that the screen offers and the one it starts with.</summary>
public sealed class ConnectionChoices
{
    /// <summary>The label of the connection from the environment variable.</summary>
    public const string EnvironmentLabel = "environment";

    public ConnectionChoices(ISeedRuntimeConfiguration configuration, string? requestedName)
    {
        if (requestedName is not null)
        {
            configuration.GetNamedConnection(requestedName);
        }

        var hasEnvironment = !string.IsNullOrWhiteSpace(configuration.ConnectionString);
        var named = configuration.ConnectionNames.Select(name => new ConnectionChoice(name, name));
        All = hasEnvironment ? [new ConnectionChoice(EnvironmentLabel, null), .. named] : [.. named];

        var initialName = requestedName ?? (hasEnvironment ? null : configuration.DefaultConnectionName);
        InitialIndex = Math.Max(0, All.ToList().FindIndex(
            choice => string.Equals(choice.Name, initialName, StringComparison.OrdinalIgnoreCase)));
    }

    public IReadOnlyList<ConnectionChoice> All { get; }

    public int InitialIndex { get; }

    /// <summary>Whether there is anything to pick besides the environment variable.</summary>
    public bool CanPick => All.Any(choice => choice.Name is not null);
}
