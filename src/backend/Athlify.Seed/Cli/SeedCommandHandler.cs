using Athlify.Seed.Core;

namespace Athlify.Seed.Cli;

/// <summary>Renders seed operations in the command line and confirms destructive requests.</summary>
public sealed class SeedCommandHandler(ISeedOperations operations, TextWriter output, TextReader input) : ISeedCommandHandler
{
    public async Task<int> RunAsync(SeedRequest request, CancellationToken cancellationToken)
    {
        try
        {
            return await ExecuteAsync(request, cancellationToken);
        }
        catch (SeedException exception)
        {
            await output.WriteLineAsync($"Error: {exception.Message}");
            return 1;
        }
    }

    private async Task<int> ExecuteAsync(SeedRequest request, CancellationToken cancellationToken)
    {
        var plan = operations.Prepare(request);
        await output.WriteLineAsync($"Database: {plan.Target}");
        await output.WriteLineAsync($"User:     {request.User}");
        await output.WriteLineAsync($"Areas:    {string.Join(", ", plan.ResolvedAreas)}");
        if (request.Verb == SeedVerb.Seed)
        {
            await output.WriteLineAsync($"Seed:     {request.Seed}, reference date {request.ReferenceDate:yyyy-MM-dd}, size {request.Size}");
        }

        if (!await ConfirmedAsync(plan))
        {
            await output.WriteLineAsync("Cancelled.");
            return 1;
        }

        var result = await operations.RunAsync(plan, destructiveApproved: true, progress: null, cancellationToken);
        foreach (var area in result.Results)
        {
            await output.WriteLineAsync($"{area.Area,-20} {area.Summary}");
        }

        return 0;
    }

    private async Task<bool> ConfirmedAsync(SeedOperationPlan plan)
    {
        if (!plan.IsDestructive || plan.Request.Yes)
        {
            return true;
        }

        await output.WriteAsync($"This removes every row of these areas of '{plan.Request.User}'. Continue? [y/N] ");
        var answer = await input.ReadLineAsync();
        return answer?.Trim().ToLowerInvariant() is "y" or "yes";
    }
}
