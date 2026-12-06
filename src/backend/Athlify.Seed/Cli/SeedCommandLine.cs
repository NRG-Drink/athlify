using System.CommandLine;
using Athlify.Seed.Core;

namespace Athlify.Seed.Cli;

/// <summary>Defines the verbs <c>seed</c>, <c>clear</c> and <c>status</c> and hands each parsed command to the handler.</summary>
public sealed class SeedCommandLine(ISeedCommandHandler handler)
{
    public const int DefaultSeed = 20261126;
    public const string DefaultUser = "user";

    public RootCommand Build()
    {
        var root = new RootCommand("Inserts, removes and counts sample data of one Athlify user.");
        root.Add(BuildSeed());
        root.Add(BuildClear());
        root.Add(BuildStatus());
        return root;
    }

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
            DefaultValueFactory = _ => DateOnly.FromDateTime(DateTime.UtcNow),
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
                common.User(parseResult),
                common.Connection(parseResult),
                parseResult.GetValue(reset),
                common.Force(parseResult),
                parseResult.GetValue(yes)),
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
                DateOnly.FromDateTime(DateTime.UtcNow),
                common.User(parseResult),
                common.Connection(parseResult),
                Reset: false,
                common.Force(parseResult),
                parseResult.GetValue(yes)),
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
                DateOnly.FromDateTime(DateTime.UtcNow),
                common.User(parseResult),
                common.Connection(parseResult),
                Reset: false,
                common.Force(parseResult),
                Yes: false),
            cancellationToken));
        return command;
    }

    private sealed class CommonOptions
    {
        private readonly Option<string> user = new("--user")
        {
            Description = "Username that owns the rows.",
            DefaultValueFactory = _ => DefaultUser,
        };

        private readonly Option<string?> connection = new("--connection")
        {
            Description = "PostgreSQL connection string. Default: environment variable ConnectionStrings__postgres-db.",
        };

        private readonly Option<bool> force = new("--force")
        {
            Description = "Allow a database that is not local or an environment that is Production.",
        };

        public void AddTo(Command command)
        {
            command.Add(user);
            command.Add(connection);
            command.Add(force);
        }

        public string User(ParseResult result) => result.GetValue(user)!;

        public string? Connection(ParseResult result) => result.GetValue(connection);

        public bool Force(ParseResult result) => result.GetValue(force);
    }
}
