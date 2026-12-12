using Athlify.Seed.Cli;
using Athlify.Seed.Core;
using Athlify.Seed.Tui;
using Athlify.Model.Users;

namespace Athlify.Seed.Tests;

[Category("Seed")]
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
    public async Task ClearReadsTheAreas()
    {
        var (exitCode, request) = await RunAsync("clear", "all", "--yes");

        await Assert.That(exitCode).IsEqualTo(0);
        await Assert.That(request!.Verb).IsEqualTo(SeedVerb.Clear);
        await Assert.That(request.Areas).IsEquivalentTo(new[] { "all" });
        await Assert.That(request.Yes).IsTrue();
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
