using Athlify.Seed;
using Athlify.Seed.Cli;
using Athlify.Seed.Core;
using Athlify.Seed.Safety;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Athlify.Api.Tests.Seeding;

public class SeedOperationsTests
{
    private const string Connection = "Host=localhost;Port=5432;Database=seed-tests;Username=postgres;Password=secret";

    [Test]
    public async Task StatusIsScopedToTheRequestedUserAndReturnsASanitizedTarget()
    {
        await using var database = new SeedTestDatabase();
        await database.AddUserAsync("target");
        var other = await database.AddUserAsync("other");
        await using var services = SeedApplication.CreateServices(TextWriter.Null, TextReader.Null);
        var runner = services.GetRequiredService<SeedRunner>();
        await runner.SeedAsync(other, ["events"], reset: false, CancellationToken.None);
        var operations = CreateOperations(services, database, new TestRuntimeConfiguration(Connection, "Development"));
        var plan = operations.Prepare(Request(SeedVerb.Status, "target"));

        var result = await operations.RunAsync(plan, destructiveApproved: false, progress: null, CancellationToken.None);

        await Assert.That(result.User).IsEqualTo("target");
        await Assert.That(result.Target.ToString()).IsEqualTo("postgres@localhost:5432/seed-tests");
        await Assert.That(result.Target.ToString()).DoesNotContain("secret");
        await Assert.That(result.Results.Single(area => area.Area == "events").Rows).IsEqualTo(0);
        await Assert.That(result.Results.All(area => area.Action == AreaAction.Counted)).IsTrue();
    }

    [Test]
    public async Task ResetPlanShowsOnlyNamedClearAreasAndIncludesSeedPrerequisites()
    {
        await using var database = new SeedTestDatabase();
        await using var services = SeedApplication.CreateServices(TextWriter.Null, TextReader.Null);
        var operations = CreateOperations(services, database, new TestRuntimeConfiguration(Connection, "Development"));

        var plan = operations.Prepare(Request(SeedVerb.Seed, "target", ["maintenance-cycles"], reset: true));

        await Assert.That(plan.ResolvedAreas).IsEquivalentTo(new[] { "tags", "bikes", "gadgets", "maintenance-cycles" });
        await Assert.That(plan.AreasToClear).IsEquivalentTo(new[] { "maintenance-cycles" });
    }

    [Test]
    public async Task DestructiveOperationsRequireApprovalBeforeOpeningTheTarget()
    {
        await using var database = new SeedTestDatabase();
        await database.AddUserAsync("target");
        await using var services = SeedApplication.CreateServices(TextWriter.Null, TextReader.Null);
        var operations = CreateOperations(services, database, new TestRuntimeConfiguration(Connection, "Development"));
        var plan = operations.Prepare(Request(SeedVerb.Clear, "target", ["all"]));

        await Assert.ThrowsAsync<SeedException>(
            () => operations.RunAsync(plan, destructiveApproved: false, progress: null, CancellationToken.None));
        await using var target = await database.OpenAsync(Connection, "target", CancellationToken.None);
        await Assert.That(await target.Db.Events.CountAsync()).IsEqualTo(0);
    }

    [Test]
    public async Task InvalidConnectionErrorsNeverEchoTheConnectionString()
    {
        var exception = Assert.Throws<SeedException>(() => DatabaseTarget.From("Password=sentinel;Host=localhost;Invalid"));

        await Assert.That(exception.Message).Contains("not valid");
        await Assert.That(exception.Message).DoesNotContain("sentinel");
    }

    [Test]
    public async Task SeedReportsCompletedAreasAndPreservesTheExistingCliDefaults()
    {
        await using var database = new SeedTestDatabase();
        await database.AddUserAsync("target");
        await using var services = SeedApplication.CreateServices(TextWriter.Null, TextReader.Null);
        var operations = CreateOperations(services, database, new TestRuntimeConfiguration(Connection, "Development"));
        var plan = operations.Prepare(Request(SeedVerb.Seed, "target", ["tags"]));
        var progress = new CapturingProgress();

        var result = await operations.RunAsync(plan, destructiveApproved: false, progress, CancellationToken.None);

        await Assert.That(result.Results.Single().Rows).IsEqualTo(8);
        await Assert.That(progress.Results.Select(area => area.Area)).IsEquivalentTo(new[] { "tags" });
        await Assert.That(result.Results.Single().Action).IsEqualTo(AreaAction.Seeded);
    }

    [Test]
    public async Task NonLocalTargetsAreRefusedWhilePreparingAWriteButNotAStatus()
    {
        await using var database = new SeedTestDatabase();
        await using var services = SeedApplication.CreateServices(TextWriter.Null, TextReader.Null);
        var operations = CreateOperations(services, database, new TestRuntimeConfiguration(Connection, "Development"));
        const string remote = "Host=db.example.com;Database=athlify;Username=postgres;Password=secret";

        var statusPlan = operations.Prepare(Request(SeedVerb.Status, "target", connection: remote));

        await Assert.That(statusPlan.Target.Host).IsEqualTo("db.example.com");
        var exception = Assert.Throws<SeedException>(
            () => operations.Prepare(Request(SeedVerb.Clear, "target", ["tags"], connection: remote)));
        await Assert.That(exception.Message).DoesNotContain("secret");
        await Assert.That(operations.Prepare(Request(SeedVerb.Clear, "target", ["tags"], connection: remote, force: true)).IsDestructive)
            .IsTrue();
    }

    [Test]
    public async Task ApprovedClearRemovesOnlyTheNamedAreasOfTheTargetUser()
    {
        await using var database = new SeedTestDatabase();
        var target = await database.AddUserAsync("target");
        var other = await database.AddUserAsync("other");
        await using var services = SeedApplication.CreateServices(TextWriter.Null, TextReader.Null);
        var runner = services.GetRequiredService<SeedRunner>();
        await runner.SeedAsync(target, ["tags", "events"], reset: false, CancellationToken.None);
        await runner.SeedAsync(other, ["tags", "events"], reset: false, CancellationToken.None);
        var operations = CreateOperations(services, database, new TestRuntimeConfiguration(Connection, "Development"));
        var plan = operations.Prepare(Request(SeedVerb.Clear, "target", ["events"]));

        var result = await operations.RunAsync(plan, destructiveApproved: true, progress: null, CancellationToken.None);

        await Assert.That(result.Results.Single().Action).IsEqualTo(AreaAction.Cleared);
        var counts = (await operations.RunAsync(
                operations.Prepare(Request(SeedVerb.Status, "target")),
                destructiveApproved: false,
                progress: null,
                CancellationToken.None)).Results.ToDictionary(area => area.Area, area => area.Rows);
        var otherCounts = (await operations.RunAsync(
                operations.Prepare(Request(SeedVerb.Status, "other")),
                destructiveApproved: false,
                progress: null,
                CancellationToken.None)).Results.ToDictionary(area => area.Area, area => area.Rows);
        await Assert.That(counts["events"]).IsEqualTo(0);
        await Assert.That(counts["tags"]).IsEqualTo(8);
        await Assert.That(otherCounts["events"]).IsGreaterThan(0);
    }

    [Test]
    public async Task ApprovedResetClearsTheNamedAreaAndSeedsItAgain()
    {
        await using var database = new SeedTestDatabase();
        var target = await database.AddUserAsync("target");
        await using var services = SeedApplication.CreateServices(TextWriter.Null, TextReader.Null);
        await services.GetRequiredService<SeedRunner>().SeedAsync(target, ["tags"], reset: false, CancellationToken.None);
        var operations = CreateOperations(services, database, new TestRuntimeConfiguration(Connection, "Development"));
        var plan = operations.Prepare(Request(SeedVerb.Seed, "target", ["tags"], reset: true));
        var progress = new CapturingProgress();

        var result = await operations.RunAsync(plan, destructiveApproved: true, progress, CancellationToken.None);

        await Assert.That(plan.IsDestructive).IsTrue();
        await Assert.That(result.Results.Select(area => area.Action)).IsEquivalentTo(new[] { AreaAction.Cleared, AreaAction.Seeded });
        await Assert.That(progress.Results.Count).IsEqualTo(2);
    }

    [Test]
    [Arguments(SeedVerb.Seed, false, false)]
    [Arguments(SeedVerb.Seed, true, true)]
    [Arguments(SeedVerb.Clear, false, true)]
    [Arguments(SeedVerb.Status, false, false)]
    public async Task OnlyClearAndResetPlansAreDestructive(SeedVerb verb, bool reset, bool expected)
    {
        await using var database = new SeedTestDatabase();
        await using var services = SeedApplication.CreateServices(TextWriter.Null, TextReader.Null);
        var operations = CreateOperations(services, database, new TestRuntimeConfiguration(Connection, "Development"));

        var plan = operations.Prepare(Request(verb, "target", ["tags"], reset));

        await Assert.That(plan.IsDestructive).IsEqualTo(expected);
    }

    [Test]
    [Arguments("Host=explicit", "saved", "Host=environment", "explicit")]
    [Arguments(null, "saved", "Host=environment", "saved")]
    [Arguments(null, null, "Host=environment", "environment")]
    [Arguments(null, null, null, "fallback")]
    public async Task TheConnectionComesFromTheMostSpecificSource(
        string? connection,
        string? connectionName,
        string? environmentConnection,
        string expectedHost)
    {
        await using var database = new SeedTestDatabase();
        await using var services = SeedApplication.CreateServices(TextWriter.Null, TextReader.Null);
        var configuration = new TestRuntimeConfiguration(environmentConnection, "Development", defaultConnectionName: "fallback")
        {
            Connections = { ["saved"] = "Host=saved", ["fallback"] = "Host=fallback" },
        };
        var operations = CreateOperations(services, database, configuration);
        var request = Request(SeedVerb.Status, "target") with { Connection = connection, ConnectionName = connectionName };

        var plan = operations.Prepare(request);

        await Assert.That(plan.Target.Host).IsEqualTo(expectedHost);
    }

    [Test]
    public async Task WithoutAnyConnectionTheErrorNamesTheWaysToSetOne()
    {
        await using var database = new SeedTestDatabase();
        await using var services = SeedApplication.CreateServices(TextWriter.Null, TextReader.Null);
        var operations = CreateOperations(services, database, new TestRuntimeConfiguration(null, "Development"));

        var exception = Assert.Throws<SeedException>(
            () => operations.Prepare(Request(SeedVerb.Status, "target") with { Connection = null }));

        await Assert.That(exception.Message).Contains("--connection-name");
        await Assert.That(exception.Message).Contains(SeedRuntimeConfiguration.SettingsFile);
    }

    [Test]
    public async Task ClearWithoutAnyAreaIsRefusedInsteadOfClearingEverything()
    {
        await using var database = new SeedTestDatabase();
        await using var services = SeedApplication.CreateServices(TextWriter.Null, TextReader.Null);
        var operations = CreateOperations(services, database, new TestRuntimeConfiguration(Connection, "Development"));

        var exception = Assert.Throws<SeedException>(() => operations.Prepare(Request(SeedVerb.Clear, "target", [])));

        await Assert.That(exception.Message).Contains("at least one area");
    }

    [Test]
    public async Task ASavedConnectionToARemoteHostIsStillRefusedForWrites()
    {
        await using var database = new SeedTestDatabase();
        await using var services = SeedApplication.CreateServices(TextWriter.Null, TextReader.Null);
        var configuration = new TestRuntimeConfiguration(null, "Development")
        {
            Connections = { ["remote"] = "Host=db.example.com;Password=secret" },
        };
        var operations = CreateOperations(services, database, configuration);

        var exception = Assert.Throws<SeedException>(() => operations.Prepare(
            Request(SeedVerb.Clear, "target", ["tags"]) with { Connection = null, ConnectionName = "remote" }));

        await Assert.That(exception.Message).Contains("'db.example.com' is not a local development host");
        await Assert.That(exception.Message).DoesNotContain("secret");
    }

    private static SeedOperations CreateOperations(
        ServiceProvider services,
        SeedTestDatabase database,
        ISeedRuntimeConfiguration runtimeConfiguration) => new(
        services.GetRequiredService<SeedRegistry>(),
        services.GetRequiredService<SeedRunner>(),
        new TargetGuard(),
        database,
        runtimeConfiguration);

    private static SeedRequest Request(
        SeedVerb verb,
        string user,
        IReadOnlyList<string>? areas = null,
        bool reset = false,
        string? connection = null,
        bool force = false) => new(
        verb,
        areas ?? [],
        SeedSize.Small,
        SeedCommandLine.DefaultSeed,
        SeedTestDatabase.ReferenceDate,
        user,
        connection ?? Connection,
        reset,
        force,
        Yes: false);

    private sealed class CapturingProgress : IProgress<AreaResult>
    {
        public List<AreaResult> Results { get; } = [];

        public void Report(AreaResult value) => Results.Add(value);
    }
}
