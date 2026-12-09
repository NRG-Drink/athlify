using Athlify.Seed.Cli;
using Athlify.Seed.Core;
using Athlify.Seed.Tui;

namespace Athlify.Api.Tests.Seeding;

public class SeedCommandLineTests
{
    private static async Task<(int ExitCode, SeedRequest? Request)> RunAsync(params string[] args)
    {
        var handler = new CapturingHandler();
        var tuiHost = new CapturingTuiHost();
        var root = new SeedCommandLine(handler, tuiHost).Build();
        var exitCode = await root.Parse(args).InvokeAsync();
        return (exitCode, handler.Request);
    }

    [Test]
    public async Task SeedWithoutOptionsUsesTheDefaults()
    {
        var (exitCode, request) = await RunAsync("seed");

        await Assert.That(exitCode).IsEqualTo(0);
        await Assert.That(request!.Verb).IsEqualTo(SeedVerb.Seed);
        await Assert.That(request.Areas.Count).IsEqualTo(0);
        await Assert.That(request.Size).IsEqualTo(SeedSize.Default);
        await Assert.That(request.Seed).IsEqualTo(SeedCommandLine.DefaultSeed);
        await Assert.That(request.User).IsEqualTo("user");
        await Assert.That(request.Connection).IsNull();
        await Assert.That(request.ConnectionName).IsNull();
        await Assert.That(request.Reset).IsFalse();
        await Assert.That(request.Force).IsFalse();
        await Assert.That(request.Yes).IsFalse();
    }

    [Test]
    public async Task SeedReadsAreasAndOptions()
    {
        var (_, request) = await RunAsync(
            "seed", "events", "body-stats", "--size", "large", "--seed", "7", "--reference-date", "2026-01-31",
            "--user", "mia", "--connection", "Host=db", "--reset", "--force", "--yes");

        await Assert.That(request!.Areas).IsEquivalentTo(new[] { "events", "body-stats" });
        await Assert.That(request.Size).IsEqualTo(SeedSize.Large);
        await Assert.That(request.Seed).IsEqualTo(7);
        await Assert.That(request.ReferenceDate).IsEqualTo(new DateOnly(2026, 1, 31));
        await Assert.That(request.User).IsEqualTo("mia");
        await Assert.That(request.Connection).IsEqualTo("Host=db");
        await Assert.That(request.Reset).IsTrue();
        await Assert.That(request.Force).IsTrue();
        await Assert.That(request.Yes).IsTrue();
    }

    [Test]
    public async Task ClearReadsTheAreas()
    {
        var (exitCode, request) = await RunAsync("clear", "all", "--yes");

        await Assert.That(exitCode).IsEqualTo(0);
        await Assert.That(request!.Verb).IsEqualTo(SeedVerb.Clear);
        await Assert.That(request.Areas).IsEquivalentTo(new[] { "all" });
        await Assert.That(request.Yes).IsTrue();
    }

    [Test]
    public async Task StatusReadsTheTarget()
    {
        var (_, request) = await RunAsync("status", "--user", "mia");

        await Assert.That(request!.Verb).IsEqualTo(SeedVerb.Status);
        await Assert.That(request.User).IsEqualTo("mia");
    }

    [Test]
    [Arguments("clear")]
    [Arguments("seed", "--size", "huge")]
    [Arguments("seed", "--reference-date", "yesterday")]
    [Arguments("seed", "--seed", "x")]
    [Arguments("unknown")]
    public async Task InvalidInputFailsWithoutRunningTheHandler(params string[] args)
    {
        var (exitCode, request) = await RunAsync(args);

        await Assert.That(exitCode).IsNotEqualTo(0);
        await Assert.That(request).IsNull();
    }

    [Test]
    [Arguments("--user", "mia", "--connection-name", "compose")]
    [Arguments("tui", "--user", "mia", "--connection-name", "compose")]
    public async Task TuiStartsWithoutACommandAndForTheTuiCommand(params string[] args)
    {
        var tuiHost = new CapturingTuiHost();
        var handler = new CapturingHandler();
        var root = new SeedCommandLine(handler, tuiHost).Build();

        var exitCode = await root.Parse(args).InvokeAsync();

        await Assert.That(exitCode).IsEqualTo(0);
        await Assert.That(tuiHost.Options).IsEqualTo(new SeedTuiOptions("mia", "compose"));
        await Assert.That(handler.Request).IsNull();
    }

    [Test]
    public async Task TuiUsesTheDefaultUserWhenNothingIsPassed()
    {
        var tuiHost = new CapturingTuiHost();

        await new SeedCommandLine(new CapturingHandler(), tuiHost).Build().Parse([]).InvokeAsync();

        await Assert.That(tuiHost.Options).IsEqualTo(new SeedTuiOptions(SeedCommandLine.DefaultUser));
    }

    [Test]
    [Arguments("--user", "mia", "clear", "all", "--connection-name", "compose")]
    [Arguments("clear", "all", "--user", "mia", "--connection-name", "compose")]
    public async Task UserAndConnectionNameWorkBeforeAndAfterTheCommand(params string[] args)
    {
        var (exitCode, request) = await RunAsync(args);

        await Assert.That(exitCode).IsEqualTo(0);
        await Assert.That(request!.User).IsEqualTo("mia");
        await Assert.That(request.ConnectionName).IsEqualTo("compose");
    }

    private sealed class CapturingTuiHost : ISeedTuiHost
    {
        public SeedTuiOptions? Options { get; private set; }

        public Task<int> RunAsync(SeedTuiOptions options, CancellationToken cancellationToken)
        {
            Options = options;
            return Task.FromResult(0);
        }
    }

    private sealed class CapturingHandler : ISeedCommandHandler
    {
        public SeedRequest? Request { get; private set; }

        public Task<int> RunAsync(SeedRequest request, CancellationToken cancellationToken)
        {
            Request = request;
            return Task.FromResult(0);
        }
    }
}
