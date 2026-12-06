using Athlify.Seed.Core;
using Athlify.Seed.Database;
using Athlify.Seed.Safety;

namespace Athlify.Seed.Cli;

/// <summary>Prints the target, runs the safety checks and the confirmation, then executes the command.</summary>
public sealed class SeedCommandHandler(
    SeedRegistry registry,
    SeedRunner runner,
    TargetGuard guard,
    TargetDatabase targetDatabase,
    TextWriter output,
    TextReader input) : ISeedCommandHandler
{
    public const string ConnectionVariable = "ConnectionStrings__postgres-db";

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
        var connection = request.Connection
            ?? Environment.GetEnvironmentVariable(ConnectionVariable)
            ?? throw new SeedException($"No connection. Pass --connection or set the environment variable {ConnectionVariable}.");
        var target = DatabaseTarget.From(connection);
        var areas = request.Verb == SeedVerb.Status
            ? registry.All
            : registry.Resolve(request.Areas, includePrerequisites: request.Verb == SeedVerb.Seed);

        if (request.Verb != SeedVerb.Status)
        {
            var environment = Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT")
                ?? Environment.GetEnvironmentVariable("DOTNET_ENVIRONMENT");
            guard.EnsureWritable(target, environment, request.Force);
        }

        await output.WriteLineAsync($"Database: {target}");
        await output.WriteLineAsync($"User:     {request.User}");
        await output.WriteLineAsync($"Areas:    {string.Join(", ", areas.Select(area => area.Name))}");
        if (request.Verb == SeedVerb.Seed)
        {
            await output.WriteLineAsync($"Seed:     {request.Seed}, reference date {request.ReferenceDate:yyyy-MM-dd}, size {request.Size}");
        }

        if (!await ConfirmedAsync(request))
        {
            await output.WriteLineAsync("Cancelled.");
            return 1;
        }

        await using var database = await targetDatabase.OpenAsync(connection, request.User, cancellationToken);
        var context = new SeedContext(
            database.Db,
            database.UserId,
            request.Seed,
            request.ReferenceDate,
            SeedVolumes.For(request.Size));
        var results = request.Verb switch
        {
            SeedVerb.Seed => await runner.SeedAsync(context, request.Areas, request.Reset, cancellationToken),
            SeedVerb.Clear => await runner.ClearAsync(context, request.Areas, cancellationToken),
            _ => await runner.StatusAsync(context, cancellationToken),
        };

        foreach (var result in results)
        {
            await output.WriteLineAsync($"{result.Area,-20} {Describe(result)}");
        }

        return 0;
    }

    private async Task<bool> ConfirmedAsync(SeedRequest request)
    {
        var destructive = request.Verb == SeedVerb.Clear || (request.Verb == SeedVerb.Seed && request.Reset);
        if (!destructive || request.Yes)
        {
            return true;
        }

        await output.WriteAsync($"This removes every row of these areas of '{request.User}'. Continue? [y/N] ");
        var answer = await input.ReadLineAsync();
        return string.Equals(answer?.Trim(), "y", StringComparison.OrdinalIgnoreCase)
            || string.Equals(answer?.Trim(), "yes", StringComparison.OrdinalIgnoreCase);
    }

    private static string Describe(AreaResult result) => result.Action switch
    {
        AreaAction.Seeded => $"seeded, {result.Rows} inserted",
        AreaAction.Skipped => $"skipped, {result.Rows} existing",
        AreaAction.Cleared => $"cleared, {result.Rows} removed",
        _ => $"{result.Rows} rows",
    };
}
