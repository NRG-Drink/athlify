namespace Athlify.Seed.Tui;

/// <summary>Reports whether the process has an interactive terminal.</summary>
public interface IInteractiveTerminal
{
    bool IsAvailable { get; }
}
