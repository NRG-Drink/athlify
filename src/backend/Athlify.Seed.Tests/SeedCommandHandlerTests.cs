using Athlify.Seed.Cli;
using Athlify.Seed.Core;
using Athlify.Seed.Safety;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

namespace Athlify.Seed.Tests;

[Category("#Unit")]
[Category("Seed")]
public sealed class SeedCommandHandlerTests
{
    private const string Connection = "Host=localhost;Port=5432;Database=seed-tests;Username=postgres;Password=secret";

    [Test]
    public async Task AClearThatIsNotConfirmedIsCancelledAndKeepsTheRows()
    {
        await using var database = new SeedTestDatabase();
        using var host = Program.CreateHost(TextWriter.Null, TextReader.Null);
        await SeedTagsAsync(host, database);
        var output = new StringWriter();

        var exitCode = await Handler(host, database, output, "n").RunAsync(ClearTags(), CancellationToken.None);

        await Assert.That(exitCode).IsEqualTo(1);
        await Assert.That(output.ToString()).Contains("Continue? [y/N]");
        await Assert.That(output.ToString()).Contains("Cancelled.");
        await Assert.That(await CountTagsAsync(database)).IsGreaterThan(0);
    }

    [Test]
    public async Task AConfirmedClearRemovesTheRowsAndReportsEachArea()
    {
        await using var database = new SeedTestDatabase();
        using var host = Program.CreateHost(TextWriter.Null, TextReader.Null);
        await SeedTagsAsync(host, database);
        var output = new StringWriter();

        var exitCode = await Handler(host, database, output, " Yes ").RunAsync(ClearTags(), CancellationToken.None);

        await Assert.That(exitCode).IsEqualTo(0);
        await Assert.That(output.ToString()).Contains("User:     target");
        await Assert.That(output.ToString()).Contains("cleared,");
        await Assert.That(output.ToString()).DoesNotContain("secret");
        await Assert.That(await CountTagsAsync(database)).IsEqualTo(0);
    }

    [Test]
    public async Task ASeedErrorIsPrintedAndEndsWithExitCodeOne()
    {
        await using var database = new SeedTestDatabase();
        using var host = Program.CreateHost(TextWriter.Null, TextReader.Null);
        var output = new StringWriter();

        var exitCode = await Handler(host, database, output, "y").RunAsync(ClearTags(user: "nobody"), CancellationToken.None);

        await Assert.That(exitCode).IsEqualTo(1);
        await Assert.That(output.ToString()).Contains("Error: There is no user 'nobody'.");
    }

    private static async Task SeedTagsAsync(IHost host, SeedTestDatabase database)
    {
        var target = await database.AddUserAsync("target");
        await host.Services.GetRequiredService<SeedRunner>().SeedAsync(target, ["tags"], reset: false, CancellationToken.None);
    }

    private static async Task<int> CountTagsAsync(SeedTestDatabase database)
    {
        await using var target = await database.OpenAsync(Connection, "target", CancellationToken.None);
        return await target.Db.Tags.CountAsync();
    }

    private static SeedCommandHandler Handler(IHost host, SeedTestDatabase database, TextWriter output, string answer)
    {
        var operations = new SeedOperations(
            host.Services.GetRequiredService<SeedRegistry>(),
            host.Services.GetRequiredService<SeedRunner>(),
            new TargetGuard(),
            database,
            new TestRuntimeConfiguration(Connection, "Development"));
        return new SeedCommandHandler(operations, output, new StringReader(answer));
    }

    private static SeedRequest ClearTags(string user = "target")
        => new(
            SeedVerb.Clear,
            ["tags"],
            SeedSize.Small,
            SeedCommandLine.DefaultSeed,
            SeedTestDatabase.ReferenceDate,
            user,
            Connection,
            Reset: false,
            Force: false,
            Yes: false);
}
