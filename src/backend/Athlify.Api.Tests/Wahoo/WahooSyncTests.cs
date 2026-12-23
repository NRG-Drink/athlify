using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.Wahoo;
using Athlify.Model.Database;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using System.Text.Json;
using static Athlify.Api.Tests.Infrastructure.DomainGraphQl;

namespace Athlify.Api.Tests.Wahoo;

/// <summary>Previewing and importing Wahoo rides.</summary>
[Category("#Unit")]
[Category("Wahoo")]
public class WahooSyncTests
{
    private readonly GraphQl _graphQl = new();
    private readonly DomainGraphQl _domainGraphQl = new();

    private static readonly DateTime Start = new(2026, 6, 20, 8, 0, 0, DateTimeKind.Utc);

    private const string Preview = """
        mutation {
            previewWahooSync {
                newRideCount newRideDistance skippedCount
                duplicates { preselected ride { wahooWorkoutId distance } match { activityId distance } }
            }
        }
        """;

    private const string Import = """
        mutation($decisions: [WahooRideDecisionInput!]!) {
            importWahooSync(decisions: $decisions) {
                importedCount importedDistance linkedCount waitingCount skippedCount staleCount
                singleRide { wahooWorkoutId }
            }
        }
        """;

    private const string Status = "query { wahooStatus { connected lastSyncAt lastSyncStatus lastSyncError } }";

    private const string Activities = """
        query {
            activities(first: 200) {
                nodes { id source distance time elapsedTime tss heartRateAverage type { name } description bike { id } }
            }
        }
        """;

    [Test]
    public async Task ImportingAddsRidesOnceAndKeepsLaterEdits()
    {
        await using var factory = new WahooWebApplicationFactory();
        var client = await ConnectedClientAsync(factory);
        factory.Wahoo.Workouts.AddRange([Workout(1, Start), Workout(2, Start.AddDays(-3), meters: 20000)]);

        var preview = await PreviewAsync(client);
        var beforeImport = await ActivitiesAsync(client);
        var first = await ImportAsync(client);
        var imported = await ActivitiesAsync(client);
        var edited = imported[0].GetProperty("id").GetString();
        await _graphQl.DataAsync(client, UpdateActivityMutation,
            new { id = edited, input = _domainGraphQl.ActivityInput(date: Start, distance: 99, tss: 70) });
        var second = await ImportAsync(client);
        var after = await ActivitiesAsync(client);
        var status = (await _graphQl.DataAsync(client, Status)).GetProperty("wahooStatus");

        await Assert.That(preview.GetProperty("newRideCount").GetInt32()).IsEqualTo(2);
        await Assert.That(preview.GetProperty("newRideDistance").GetDouble()).IsEqualTo(60);
        await Assert.That(beforeImport).IsEmpty();
        await Assert.That(first.GetProperty("importedCount").GetInt32()).IsEqualTo(2);
        await Assert.That(imported[0].GetProperty("source").GetString()).IsEqualTo("WAHOO");
        await Assert.That(imported[0].GetProperty("tss").GetDouble()).IsEqualTo(55);
        await Assert.That(_graphQl.IsNull(imported[0].GetProperty("bike"))).IsTrue();
        await Assert.That(second.GetProperty("importedCount").GetInt32()).IsEqualTo(0);
        await Assert.That(after.Count).IsEqualTo(2);
        var kept = after.Single(a => a.GetProperty("id").GetString() == edited);
        await Assert.That(kept.GetProperty("distance").GetDouble()).IsEqualTo(99);
        await Assert.That(kept.GetProperty("tss").GetDouble()).IsEqualTo(70);
        await Assert.That(status.GetProperty("lastSyncStatus").GetString()).IsEqualTo("SUCCESS");
        await Assert.That(_graphQl.IsNull(status.GetProperty("lastSyncAt"))).IsFalse();
    }

    [Test]
    public async Task DeletedAndSkippedRidesDoNotComeBack()
    {
        await using var factory = new WahooWebApplicationFactory();
        var client = await ConnectedClientAsync(factory);
        factory.Wahoo.Workouts.AddRange([Workout(1, Start), Workout(2, Start.AddDays(-3))]);

        var first = await ImportAsync(client, Decision(2, "SKIP"));
        var id = (await ActivitiesAsync(client)).Single().GetProperty("id").GetString();
        await _graphQl.DataAsync(client, DeleteActivityMutation, new { id });
        var preview = await PreviewAsync(client);
        await _graphQl.DataAsync(client, "mutation { disconnectWahoo { deauthorized } }");

        await Assert.That(first.GetProperty("importedCount").GetInt32()).IsEqualTo(1);
        await Assert.That(first.GetProperty("singleRide").GetProperty("wahooWorkoutId").GetString()).IsEqualTo("1");
        await Assert.That(preview.GetProperty("newRideCount").GetInt32()).IsEqualTo(0);
        await Assert.That(await SkippedAsync(factory)).IsEquivalentTo(new long[] { 2 });
    }

    [Test]
    public async Task OriginalsOfAMergedImportStayKnown()
    {
        await using var factory = new WahooWebApplicationFactory();
        var client = await ConnectedClientAsync(factory);
        factory.Wahoo.Workouts.AddRange([Workout(1, Start), Workout(2, Start.AddHours(2))]);
        await ImportAsync(client);
        var ids = (await ActivitiesAsync(client)).Select(a => a.GetProperty("id").GetString()).ToArray();
        await _graphQl.DataAsync(client, "mutation($ids: [ID!]!) { mergeActivities(activityIds: $ids) { id } }", new { ids });

        var preview = await PreviewAsync(client);

        await Assert.That(preview.GetProperty("newRideCount").GetInt32()).IsEqualTo(0);
        await Assert.That(preview.GetProperty("duplicates").GetArrayLength()).IsEqualTo(0);
    }

    [Test]
    public async Task LinkingKeepsTheUsersValuesAndFillsOnlyEmptyElapsedTimeAndTss()
    {
        await using var factory = new WahooWebApplicationFactory();
        var client = await ConnectedClientAsync(factory);
        await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(date: Start.AddHours(1), distance: 41, time: 3500));
        factory.Wahoo.Workouts.Add(Workout(1, Start));

        var duplicate = (await PreviewAsync(client)).GetProperty("duplicates")[0];
        var activityId = duplicate.GetProperty("match").GetProperty("activityId").GetString();
        var result = await ImportAsync(client, Decision(1, "LINK", activityId));
        var activity = (await ActivitiesAsync(client)).Single();
        var again = await PreviewAsync(client);

        await Assert.That(duplicate.GetProperty("preselected").GetBoolean()).IsTrue();
        await Assert.That(result.GetProperty("linkedCount").GetInt32()).IsEqualTo(1);
        await Assert.That(result.GetProperty("importedCount").GetInt32()).IsEqualTo(0);
        await Assert.That(activity.GetProperty("source").GetString()).IsEqualTo("MANUAL");
        await Assert.That(activity.GetProperty("distance").GetDouble()).IsEqualTo(41);
        await Assert.That(activity.GetProperty("time").GetInt32()).IsEqualTo(3500);
        await Assert.That(activity.GetProperty("elapsedTime").GetInt32()).IsEqualTo(4000);
        await Assert.That(activity.GetProperty("tss").GetDouble()).IsEqualTo(55);
        await Assert.That(again.GetProperty("duplicates").GetArrayLength()).IsEqualTo(0);
        await Assert.That(again.GetProperty("newRideCount").GetInt32()).IsEqualTo(0);
    }

    [Test]
    public async Task LinkingDoesNotOverwriteAManualTss()
    {
        await using var factory = new WahooWebApplicationFactory();
        var client = await ConnectedClientAsync(factory);
        await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(date: Start.AddHours(1), distance: 41, time: 3500, tss: 90));
        factory.Wahoo.Workouts.Add(Workout(1, Start));

        var duplicate = (await PreviewAsync(client)).GetProperty("duplicates")[0];
        var activityId = duplicate.GetProperty("match").GetProperty("activityId").GetString();
        var result = await ImportAsync(client, Decision(1, "LINK", activityId));
        var activity = (await ActivitiesAsync(client)).Single();

        await Assert.That(result.GetProperty("linkedCount").GetInt32()).IsEqualTo(1);
        await Assert.That(activity.GetProperty("tss").GetDouble()).IsEqualTo(90);
    }

    [Test]
    public async Task UndecidedRidesWaitAndOutdatedChoicesAreNotApplied()
    {
        await using var factory = new WahooWebApplicationFactory();
        var client = await ConnectedClientAsync(factory);
        var manual = await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(date: Start, distance: 40));
        factory.Wahoo.Workouts.AddRange([Workout(1, Start), Workout(2, Start.AddDays(-5))]);

        var undecided = await ImportAsync(client);
        var wrongTarget = await ImportAsync(client, Decision(1, "LINK", null), Decision(999, "IMPORT"));
        var gravel = await _domainGraphQl.CreateActivityTypeAsync(client, "Gravel");
        var imported = await ImportAsync(client, Decision(1, "IMPORT", typeId: gravel));
        var activities = await ActivitiesAsync(client);

        await Assert.That(undecided.GetProperty("waitingCount").GetInt32()).IsEqualTo(1);
        await Assert.That(undecided.GetProperty("importedCount").GetInt32()).IsEqualTo(1);
        await Assert.That(wrongTarget.GetProperty("staleCount").GetInt32()).IsEqualTo(2);
        await Assert.That(wrongTarget.GetProperty("importedCount").GetInt32()).IsEqualTo(0);
        await Assert.That(imported.GetProperty("importedCount").GetInt32()).IsEqualTo(1);
        await Assert.That(activities.Count).IsEqualTo(3);
        await Assert.That(activities.Select(_domainGraphQl.TypeName)).Contains("Gravel");
        await Assert.That(activities.Select(a => a.GetProperty("id").GetString()))
            .Contains(manual.GetProperty("id").GetString());
    }

    [Test]
    public async Task AllPagesAreReadAndAnEmptyAccountCountsAsSynchronized()
    {
        await using var factory = new WahooWebApplicationFactory();
        var client = await ConnectedClientAsync(factory);

        await PreviewAsync(client);
        var empty = (await _graphQl.DataAsync(client, Status)).GetProperty("wahooStatus");
        factory.Wahoo.RequestedPages.Clear();
        factory.Wahoo.MaxPerPage = 2;
        factory.Wahoo.Workouts.AddRange(Enumerable.Range(1, 5).Select(i => Workout(i, Start.AddDays(-i))));
        var preview = await PreviewAsync(client);

        await Assert.That(empty.GetProperty("lastSyncStatus").GetString()).IsEqualTo("SUCCESS");
        await Assert.That(preview.GetProperty("newRideCount").GetInt32()).IsEqualTo(5);
        await Assert.That(factory.Wahoo.RequestedPages).IsEquivalentTo([1, 2, 3]);
    }

    [Test]
    [Arguments(WahooFailure.RateLimited, DomainGraphQLException.WahooRateLimitedCode)]
    [Arguments(WahooFailure.Unavailable, DomainGraphQLException.WahooUnavailableCode)]
    [Arguments(WahooFailure.Forbidden, DomainGraphQLException.WahooScopeMissingCode)]
    public async Task AFailedSynchronizationImportsNothingAndIsRecorded(WahooFailure failure, string code)
    {
        await using var factory = new WahooWebApplicationFactory();
        var client = await ConnectedClientAsync(factory);
        factory.Wahoo.Workouts.Add(Workout(1, Start));
        factory.Wahoo.WorkoutsFailure = failure;

        var result = await _graphQl.PostAsync(client, Import, new { decisions = Array.Empty<object>() });
        var status = (await _graphQl.DataAsync(client, Status)).GetProperty("wahooStatus");

        await Assert.That(_graphQl.ErrorCodes(result)).Contains(code);
        await Assert.That(await ActivitiesAsync(client)).IsEmpty();
        await Assert.That(status.GetProperty("lastSyncStatus").GetString()).IsEqualTo("FAILED");
        await Assert.That(status.GetProperty("lastSyncError").GetString()).IsEqualTo(code);
    }

    [Test]
    public async Task ARejectedTokenRemovesTheConnection()
    {
        await using var factory = new WahooWebApplicationFactory();
        var client = await ConnectedClientAsync(factory);
        factory.Wahoo.WorkoutsFailure = WahooFailure.Unauthorized;

        var result = await _graphQl.PostAsync(client, Preview);
        var status = (await _graphQl.DataAsync(client, Status)).GetProperty("wahooStatus");

        await Assert.That(_graphQl.ErrorCodes(result)).Contains(DomainGraphQLException.WahooAuthorizationRevokedCode);
        await Assert.That(status.GetProperty("connected").GetBoolean()).IsFalse();
    }

    [Test]
    public async Task SynchronizingNeedsTheUsersOwnConnection()
    {
        await using var factory = new WahooWebApplicationFactory();
        await ConnectedClientAsync(factory);
        var mia = await factory.CreateClientForNewUserAsync("mia@example.com");
        factory.Wahoo.Workouts.Add(Workout(1, Start));

        var result = await _graphQl.PostAsync(mia, Preview);

        await Assert.That(_graphQl.ErrorCodes(result)).Contains(DomainGraphQLException.WahooNotConnectedCode);
    }

    [Test]
    public async Task DeletingAUserRemovesSkippedRides()
    {
        await using var factory = new WahooWebApplicationFactory();
        var admin = await factory.CreateClientForNewUserAsync("admin@example.com", UserRole.Admin);
        var client = await ConnectedClientAsync(factory);
        factory.Wahoo.Workouts.Add(Workout(1, Start));
        await ImportAsync(client, Decision(1, "SKIP"));

        await _graphQl.DataAsync(admin, "mutation($id: ID!) { deleteUser(id: $id) }",
            new { id = await _graphQl.GlobalIdAsync(admin, "luca@example.com") });

        await Assert.That(await SkippedAsync(factory)).IsEmpty();
    }

    private static WahooWorkout Workout(long id, DateTime start, double meters = 40000)
        => new(id, start, 0, $"Ride {id}", new(3600, 4000, meters, 300, 140, 55, "Europe/Zurich"));

    private static object Decision(long workoutId, string action, string? activityId = null, string? typeId = null)
        => new { wahooWorkoutId = workoutId.ToString(), action, activityId, typeId };

    private async Task<HttpClient> ConnectedClientAsync(WahooWebApplicationFactory factory)
    {
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        await _graphQl.DataAsync(client, """mutation { saveWahooCredentials(clientId: "c", clientSecret: "s") { connected } }""");
        var url = new Uri((await _graphQl.DataAsync(
                client,
                """mutation { startWahooConnection(redirectUri: "http://localhost/settings") }"""))
            .GetProperty("startWahooConnection").GetString()!);
        var state = Uri.UnescapeDataString(url.Query.Split("state=")[1]);
        await _graphQl.DataAsync(
            client,
            """mutation($state: String!) { completeWahooConnection(code: "code", state: $state) { connected } }""",
            new { state });
        return client;
    }

    private async Task<JsonElement> PreviewAsync(HttpClient client)
        => (await _graphQl.DataAsync(client, Preview)).GetProperty("previewWahooSync");

    private async Task<JsonElement> ImportAsync(HttpClient client, params object[] decisions)
        => (await _graphQl.DataAsync(client, Import, new { decisions })).GetProperty("importWahooSync");

    private async Task<List<JsonElement>> ActivitiesAsync(HttpClient client)
        => [.. (await _graphQl.DataAsync(client, Activities)).GetProperty("activities").GetProperty("nodes").EnumerateArray()];

    private static async Task<List<long>> SkippedAsync(WahooWebApplicationFactory factory)
    {
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        return await db.WahooSkippedWorkouts.IgnoreQueryFilters().Select(s => s.WorkoutId).ToListAsync();
    }
}
