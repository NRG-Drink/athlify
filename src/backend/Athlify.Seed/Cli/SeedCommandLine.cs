using System.CommandLine;
using Athlify.Seed.Core;
using Athlify.Seed.Tui;

namespace Athlify.Seed.Cli;

/// <summary>
/// Defines the verbs <c>seed</c>, <c>clear</c>, <c>status</c> and <c>tui</c> and hands each parsed command to the handler.
/// Without a verb it opens the interactive tool.
/// </summary>
public sealed class SeedCommandLine(ISeedCommandHandler handler, ISeedTuiHost tuiHost)
{
    public const int DefaultSeed = 20261126;
    public const string DefaultUser = "user";

    private readonly Option<string> user = new("--user")
    {
        Description = "Username that owns the rows.",
        DefaultValueFactory = _ => DefaultUser,
        Recursive = true,
    };

    private readonly Option<string?> connectionName = new("--connection-name")
    {
        Description = $"Name of a connection in {SeedRuntimeConfiguration.SettingsFile}.",
        Recursive = true,
    };

    private static DateOnly Today() => DateOnly.FromDateTime(DateTime.UtcNow);

    public RootCommand Build()
    {
        var root = new RootCommand("Inserts, removes and counts sample data of one Athlify user. Without a command it opens the interactive tool.");
        root.Add(user);
        root.Add(connectionName);
        root.SetAction(OpenTuiAsync);
        root.Add(BuildSeed());
        root.Add(BuildClear());
        root.Add(BuildStatus());
        root.Add(BuildTui());
        return root;
    }

    private Command BuildTui()
    {
        var command = new Command("tui", "Open the interactive sample-data tool in a terminal (the default).");
        command.SetAction(OpenTuiAsync);
        return command;
    }

    private Task<int> OpenTuiAsync(ParseResult parseResult, CancellationToken cancellationToken) => tuiHost.RunAsync(
        new SeedTuiOptions(parseResult.GetValue(user)!, parseResult.GetValue(connectionName)),
        cancellationToken);

    private Command BuildSeed()
    {
        var areas = new Argument<string[]>("areas")
        {
            Description = "Areas, a profile (tss) or all. Prerequisites are added. Default: all.",
            Arity = ArgumentArity.ZeroOrMore,
        };
        var size = new Option<SeedSize>("--size") { Description = "Amount of data: small, default or large.", DefaultValueFactory = _ => SeedSize.Default };
        var seed = new Option<int>("--seed") { Description = "Base of the random numbers.", DefaultValueFactory = _ => DefaultSeed };
        var referenceDate = new Option<DateOnly>("--reference-date")
        {
            Description = "Day that dates count back from (yyyy-MM-dd). Default: today (UTC).",
            DefaultValueFactory = _ => Today(),
        };
        var reset = new Option<bool>("--reset") { Description = "Clear the named areas first." };
        var yes = new Option<bool>("--yes") { Description = "Do not ask before clearing." };
        var common = new CommonOptions();

        var command = new Command("seed", "Insert sample data. An area that already has rows of the user is skipped.");
        command.Add(areas);
        foreach (var option in new Option[] { size, seed, referenceDate, reset, yes })
        {
            command.Add(option);
        }

        common.AddTo(command);
        command.SetAction((parseResult, cancellationToken) => handler.RunAsync(
            new SeedRequest(
                SeedVerb.Seed,
                parseResult.GetValue(areas) ?? [],
                parseResult.GetValue(size),
                parseResult.GetValue(seed),
                parseResult.GetValue(referenceDate),
                parseResult.GetValue(user)!,
                common.Connection(parseResult),
                parseResult.GetValue(reset),
                common.Force(parseResult),
                parseResult.GetValue(yes),
                parseResult.GetValue(connectionName)),
            cancellationToken));
        return command;
    }

    private Command BuildClear()
    {
        var areas = new Argument<string[]>("areas")
        {
            Description = "Areas, a profile (tss) or all. Every row of the area of the user is removed.",
            Arity = ArgumentArity.OneOrMore,
        };
        var yes = new Option<bool>("--yes") { Description = "Do not ask for confirmation." };
        var common = new CommonOptions();

        var command = new Command("clear", "Remove the named areas of the user, whether sample data or not.");
        command.Add(areas);
        command.Add(yes);
        common.AddTo(command);
        command.SetAction((parseResult, cancellationToken) => handler.RunAsync(
            new SeedRequest(
                SeedVerb.Clear,
                parseResult.GetValue(areas) ?? [],
                SeedSize.Default,
                DefaultSeed,
                Today(),
                parseResult.GetValue(user)!,
                common.Connection(parseResult),
                Reset: false,
                common.Force(parseResult),
                parseResult.GetValue(yes),
                parseResult.GetValue(connectionName)),
            cancellationToken));
        return command;
    }

    private Command BuildStatus()
    {
        var common = new CommonOptions();
        var command = new Command("status", "Show how many rows each area holds for the user.");
        common.AddTo(command);
        command.SetAction((parseResult, cancellationToken) => handler.RunAsync(
            new SeedRequest(
                SeedVerb.Status,
                [],
                SeedSize.Default,
                DefaultSeed,
                Today(),
                parseResult.GetValue(user)!,
                common.Connection(parseResult),
                Reset: false,
                common.Force(parseResult),
                Yes: false,
                parseResult.GetValue(connectionName)),
            cancellationToken));
        return command;
    }

    private sealed class CommonOptions
    {
        private readonly Option<string?> connection = new("--connection")
        {
            Description = $"PostgreSQL connection string. Overrides --connection-name, the environment variable {SeedRuntimeConfiguration.ConnectionVariable} and {SeedRuntimeConfiguration.SettingsFile}.",
        };

        private readonly Option<bool> force = new("--force")
        {
            Description = "Allow a database that is not local or an environment that is Production.",
        };

        public void AddTo(Command command)
        {
            command.Add(connection);
            command.Add(force);
        }

        public string? Connection(ParseResult result) => result.GetValue(connection);

        public bool Force(ParseResult result) => result.GetValue(force);
    }
}
