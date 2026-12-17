namespace Athlify.Seed.Cli;

/// <summary>Runs a parsed command and returns the process exit code.</summary>
public interface ISeedCommandHandler
{
    Task<int> RunAsync(SeedRequest request, CancellationToken cancellationToken);
}
