using Athlify.Seed.Core;
using Terminal.Gui.App;

namespace Athlify.Seed.Tui;

/// <summary>Owns the Terminal.Gui application lifecycle for the interactive seed tool.</summary>
public sealed class SeedTuiHost(
    SeedRegistry registry,
    ISeedOperations operations,
    ISeedRuntimeConfiguration runtimeConfiguration,
    IInteractiveTerminal terminal,
    TextWriter output) : ISeedTuiHost
{
    public Task<int> RunAsync(SeedTuiOptions options, CancellationToken cancellationToken)
    {
        if (!terminal.IsAvailable)
        {
            output.WriteLine("Error: The interactive tool requires an interactive terminal. Run with --help to see the commands.");
            return Task.FromResult(2);
        }

        if (cancellationToken.IsCancellationRequested)
        {
            return Task.FromResult(130);
        }

        try
        {
            var connections = new ConnectionChoices(runtimeConfiguration, options.ConnectionName);
            using IApplication app = Application.Create().Init();
            using SeedTuiWindow window = new(options, registry, operations, connections, cancellationToken);
            app.Run(window);
            return Task.FromResult(window.ExitCode);
        }
        catch (SeedException exception)
        {
            output.WriteLine($"Error: {exception.Message}");
            return Task.FromResult(1);
        }
        catch (Exception)
        {
            output.WriteLine("Error: The interactive seed tool could not start or ended unexpectedly.");
            return Task.FromResult(1);
        }
    }
}
