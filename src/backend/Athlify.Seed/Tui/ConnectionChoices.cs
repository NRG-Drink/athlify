using Athlify.Seed.Core;

namespace Athlify.Seed.Tui;

/// <summary>The connections that the screen offers and the one it starts with.</summary>
public sealed class ConnectionChoices
{
    public ConnectionChoices(ISeedRuntimeConfiguration configuration, string? requestedName)
    {
        var chosenName = configuration.ChooseConnectionName(requestedName);
        if (chosenName is not null)
        {
            configuration.GetNamedConnection(chosenName);
        }

        var named = configuration.ConnectionNames.Select(name => new ConnectionChoice(name));
        ConnectionChoice[] choices = string.IsNullOrWhiteSpace(configuration.ConnectionString)
            ? [.. named]
            : [new ConnectionChoice(Name: null), .. named];

        All = choices;
        InitialIndex = Math.Max(0, Array.FindIndex(
            choices,
            choice => string.Equals(choice.Name, chosenName, StringComparison.OrdinalIgnoreCase)));
    }

    public IReadOnlyList<ConnectionChoice> All { get; }

    public int InitialIndex { get; }

    /// <summary>Whether there is anything to pick besides the environment variable.</summary>
    public bool CanPick => All.Any(choice => choice.Name is not null);
}
