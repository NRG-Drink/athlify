namespace Athlify.Seed.Tui;

/// <summary>Starts the Terminal.Gui seed interface for one username.</summary>
public interface ISeedTuiHost
{
    Task<int> RunAsync(SeedTuiOptions options, CancellationToken cancellationToken);
}
