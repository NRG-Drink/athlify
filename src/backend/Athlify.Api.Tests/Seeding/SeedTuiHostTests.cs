using Athlify.Seed;
using Athlify.Seed.Core;
using Athlify.Seed.Tui;
using Microsoft.Extensions.DependencyInjection;

namespace Athlify.Api.Tests.Seeding;

public class SeedTuiHostTests
{
    [Test]
    public async Task RedirectedTerminalIsRejectedBeforeAnythingIsPrepared()
    {
        await using var services = SeedApplication.CreateServices(TextWriter.Null, TextReader.Null);
        var operations = new RecordingOperations();
        var output = new StringWriter();
        var host = CreateHost(services, operations, terminalAvailable: false, output);

        var exitCode = await host.RunAsync(new SeedTuiOptions("user"), CancellationToken.None);

        await Assert.That(exitCode).IsEqualTo(2);
        await Assert.That(output.ToString()).Contains("interactive terminal");
        await Assert.That(operations.PrepareCalls).IsEqualTo(0);
    }

    [Test]
    public async Task AlreadyCancelledRunReturnsTheCancellationExitCodeWithoutStartingTheTerminal()
    {
        await using var services = SeedApplication.CreateServices(TextWriter.Null, TextReader.Null);
        var operations = new RecordingOperations();
        var host = CreateHost(services, operations, terminalAvailable: true, new StringWriter());
        using var cancelled = new CancellationTokenSource();
        await cancelled.CancelAsync();

        var exitCode = await host.RunAsync(new SeedTuiOptions("user"), cancelled.Token);

        await Assert.That(exitCode).IsEqualTo(130);
        await Assert.That(operations.PrepareCalls).IsEqualTo(0);
    }

    [Test]
    public async Task AnUnknownConnectionNameIsReportedWithoutStartingTheScreen()
    {
        await using var services = SeedApplication.CreateServices(TextWriter.Null, TextReader.Null);
        var operations = new RecordingOperations();
        var output = new StringWriter();
        var host = CreateHost(services, operations, terminalAvailable: true, output);

        var exitCode = await host.RunAsync(new SeedTuiOptions("user", "missing"), CancellationToken.None);

        await Assert.That(exitCode).IsEqualTo(1);
        await Assert.That(output.ToString()).Contains("missing");
        await Assert.That(operations.PrepareCalls).IsEqualTo(0);
    }

    private static SeedTuiHost CreateHost(
        ServiceProvider services,
        ISeedOperations operations,
        bool terminalAvailable,
        TextWriter output) => new(
        services.GetRequiredService<SeedRegistry>(),
        operations,
        new TestRuntimeConfiguration(null, "Development"),
        new FixedTerminal(terminalAvailable),
        output);

    private sealed class FixedTerminal(bool isAvailable) : IInteractiveTerminal
    {
        public bool IsAvailable { get; } = isAvailable;
    }

    private sealed class RecordingOperations : ISeedOperations
    {
        public int PrepareCalls { get; private set; }

        public SeedOperationPlan Prepare(Athlify.Seed.Cli.SeedRequest request)
        {
            PrepareCalls++;
            throw new NotSupportedException();
        }

        public Task<SeedOperationResult> RunAsync(
            SeedOperationPlan plan,
            bool destructiveApproved,
            IProgress<AreaResult>? progress,
            CancellationToken cancellationToken) => throw new NotSupportedException();
    }
}
