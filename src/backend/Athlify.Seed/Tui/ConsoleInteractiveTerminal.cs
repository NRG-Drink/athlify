namespace Athlify.Seed.Tui;

/// <summary>Checks whether standard input and output are attached to a terminal.</summary>
public sealed class ConsoleInteractiveTerminal : IInteractiveTerminal
{
    public bool IsAvailable => !Console.IsInputRedirected && !Console.IsOutputRedirected;
}
