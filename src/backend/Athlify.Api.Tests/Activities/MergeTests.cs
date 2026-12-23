using Athlify.Api.Domain.Common;
using System.Text.Json;
using static Athlify.Api.Tests.Infrastructure.DomainGraphQl;

namespace Athlify.Api.Tests.Activities;

[Category("#Unit")]
[Category("Domain")]
public class MergeTests : WebApiTestBase
{
    private readonly GraphQl _graphQl = new();
    private readonly DomainGraphQl _domainGraphQl = new();

    private const string MergedFields =
        "id source date time elapsedTime distance elevationGain tss description heartRateMin heartRateMax heartRateAverage mergedActivities { id }";

    private static readonly string Merge = $$"""
        mutation($ids: [ID!]!) { mergeActivities(activityIds: $ids) { {{MergedFields}} } }
        """;

    private static readonly string Add = $$"""
        mutation($merge: ID!, $ids: [ID!]!) { addActivitiesToMerge(mergeId: $merge, activityIds: $ids) { {{MergedFields}} } }
        """;

    private static readonly string Remove = $$"""
        mutation($merge: ID!, $activity: ID!) { removeActivityFromMerge(mergeId: $merge, activityId: $activity) { {{MergedFields}} } }
        """;

    private static readonly string Reset = $$"""
        mutation($id: ID!) { resetMergedActivity(id: $id) { {{MergedFields}} } }
        """;

    private const string Split = "mutation($id: ID!) { splitActivity(id: $id) }";

    private static readonly string Node = $$"""
        query($id: ID!) { node(id: $id) { ... on Activity { {{MergedFields}} } } }
        """;

    private async Task<JsonElement> MergeAsync(HttpClient client, params string[] ids)
        => (await _graphQl.DataAsync(client, Merge, new { ids })).GetProperty("mergeActivities");

    private async Task<IReadOnlyList<string>> ListedIdsAsync(HttpClient client)
        => _domainGraphQl.Ids(_graphQl.Nodes(await _graphQl.DataAsync(client, ActivitiesQuery), "activities"));

    [Test]
    public async Task MergingCreatesOneListedActivityWithTheSumsAndHidesTheOriginals()
    {
        var client = await CreateUserClientAsync();
        var start = DateTime.UtcNow.AddDays(-1);
        var first = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(date: start, time: 3600, distance: 30, elevationGain: 400, heartRateMin: 90, heartRateMax: 150, heartRateAverage: 120)));
        var second = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(date: start.AddHours(3), time: 1800, distance: 12.5, heartRateMin: 85, heartRateMax: 170, heartRateAverage: 150)));

        var merged = await MergeAsync(client, second, first);

        await Assert.That(merged.GetProperty("source").GetString()).IsEqualTo("MERGED");
        await Assert.That(merged.GetProperty("date").GetDateTime()).IsEqualTo(start);
        await Assert.That(merged.GetProperty("time").GetInt32()).IsEqualTo(5400);
        await Assert.That(merged.GetProperty("distance").GetDouble()).IsEqualTo(42.5);
        await Assert.That(merged.GetProperty("elevationGain").GetDouble()).IsEqualTo(400.0);
        await Assert.That(_graphQl.IsNull(merged.GetProperty("tss"))).IsTrue();
        await Assert.That(merged.GetProperty("heartRateMin").GetInt32()).IsEqualTo(85);
        await Assert.That(merged.GetProperty("heartRateMax").GetInt32()).IsEqualTo(170);
        await Assert.That(merged.GetProperty("heartRateAverage").GetInt32()).IsEqualTo(130);
        await Assert.That(_domainGraphQl.Ids(merged.GetProperty("mergedActivities").EnumerateArray())).IsEquivalentTo([first, second]);
        await Assert.That(await ListedIdsAsync(client)).IsEquivalentTo([_domainGraphQl.Id(merged)]);
        await Assert.That(_graphQl.IsNull((await _graphQl.DataAsync(client, Node, new { id = first })).GetProperty("node"))).IsTrue();
    }

    [Test]
    public async Task MergedActivityStartsWithTheFirstOriginalsFields()
    {
        var client = await CreateUserClientAsync();
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        var tag = _domainGraphQl.Id(await _domainGraphQl.CreateTagAsync(client, "Tour"));
        var start = DateTime.UtcNow.AddDays(-1);
        var first = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(date: start, typeId: await _domainGraphQl.CreateActivityTypeAsync(client, "Gravel"), bikeId: bike, name: "Alpine tour", tagIds: tag)));
        var second = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(date: start.AddHours(2), name: "Second")));

        var merged = await MergeAsync(client, first, second);

        var node = (await _graphQl.DataAsync(client, $$"""
            query($id: ID!) { node(id: $id) { ... on Activity { type { name } name bike { id } tags { id } } } }
            """, new { id = _domainGraphQl.Id(merged) })).GetProperty("node");
        await Assert.That(_domainGraphQl.TypeName(node)).IsEqualTo("Gravel");
        await Assert.That(node.GetProperty("name").GetString()).IsEqualTo("Alpine tour");
        await Assert.That(_domainGraphQl.Id(node.GetProperty("bike"))).IsEqualTo(bike);
        await Assert.That(_domainGraphQl.Ids(node.GetProperty("tags").EnumerateArray())).IsEquivalentTo([tag]);
    }

    [Test]
    public async Task MergingRejectsInvalidOriginals()
    {
        var client = await CreateUserClientAsync();
        var other = await CreateUserClientAsync("mia@example.com");
        var a = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client));
        var b = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client));
        var c = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client));
        var deleted = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client));
        var foreign = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(other));
        await _graphQl.DataAsync(client, DeleteActivityMutation, new { id = deleted });
        var merged = _domainGraphQl.Id(await MergeAsync(client, a, b));

        foreach (var ids in new[] { new[] { c }, [c, c], [c, deleted], [c, foreign], [c, a] })
        {
            var root = await _graphQl.PostAsync(client, Merge, new { ids });
            await Assert.That(_graphQl.ErrorCodes(root)).Contains(DomainGraphQLException.ValidationCode);
        }

        await Assert.That(await ListedIdsAsync(client)).IsEquivalentTo([c, merged]);
    }

    [Test]
    public async Task MergingAMergedActivityWithAnotherMergesTheOriginalsFlat()
    {
        var client = await CreateUserClientAsync();
        var a = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(time: 600, distance: 5)));
        var b = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(time: 600, distance: 5)));
        var c = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(time: 600, distance: 5)));
        var d = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(time: 600, distance: 5)));
        var first = _domainGraphQl.Id(await MergeAsync(client, a, b));
        var second = _domainGraphQl.Id(await MergeAsync(client, c, d));
        await _graphQl.DataAsync(client, UpdateActivityMutation, new { id = first, input = _domainGraphQl.ActivityInput(distance: 99) });

        var flat = await MergeAsync(client, first, second);

        await Assert.That(flat.GetProperty("time").GetInt32()).IsEqualTo(2400);
        await Assert.That(flat.GetProperty("distance").GetDouble()).IsEqualTo(20.0);
        await Assert.That(_domainGraphQl.Ids(flat.GetProperty("mergedActivities").EnumerateArray())).IsEquivalentTo([a, b, c, d]);
        await Assert.That(await ListedIdsAsync(client)).IsEquivalentTo([_domainGraphQl.Id(flat)]);
    }

    [Test]
    public async Task MergingAMergedActivityWithAPlainOneAndAddingMergesItToo()
    {
        var client = await CreateUserClientAsync();
        var ids = new List<string>();
        for (var i = 0; i < 5; i++)
        {
            ids.Add(_domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(time: 600, distance: 5))));
        }

        var first = _domainGraphQl.Id(await MergeAsync(client, ids[0], ids[1]));
        var second = _domainGraphQl.Id(await MergeAsync(client, ids[2], ids[3]));

        var withPlain = await MergeAsync(client, first, ids[4]);
        var added = (await _graphQl.DataAsync(client, Add, new { merge = _domainGraphQl.Id(withPlain), ids = new[] { second } })).GetProperty("addActivitiesToMerge");
        var self = await _graphQl.PostAsync(client, Add, new { merge = _domainGraphQl.Id(withPlain), ids = new[] { _domainGraphQl.Id(withPlain) } });

        await Assert.That(withPlain.GetProperty("mergedActivities").GetArrayLength()).IsEqualTo(3);
        await Assert.That(added.GetProperty("mergedActivities").GetArrayLength()).IsEqualTo(5);
        await Assert.That(added.GetProperty("time").GetInt32()).IsEqualTo(3000);
        await Assert.That(_graphQl.ErrorCodes(self)).Contains(DomainGraphQLException.ValidationCode);
        await Assert.That(await ListedIdsAsync(client)).IsEquivalentTo([_domainGraphQl.Id(withPlain)]);
    }

    [Test]
    public async Task ResettingCalculatesTheValuesFromTheOriginalsAgain()
    {
        var client = await CreateUserClientAsync();
        var a = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(time: 600, distance: 5, tss: 20)));
        var b = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(time: 1200, distance: 15, tss: 30)));
        var merged = _domainGraphQl.Id(await MergeAsync(client, a, b));
        var edited = (await _graphQl.DataAsync(client, UpdateActivityMutation, new { id = merged, input = _domainGraphQl.ActivityInput(time: 5, distance: 99, tss: 80) })).GetProperty("updateActivity");

        var reset = (await _graphQl.DataAsync(client, Reset, new { id = merged })).GetProperty("resetMergedActivity");
        var plainReset = (await _graphQl.DataAsync(client, Reset, new { id = a })).GetProperty("resetMergedActivity");

        await Assert.That(edited.GetProperty("tss").GetDouble()).IsEqualTo(80.0);
        await Assert.That(reset.GetProperty("tss").GetDouble()).IsEqualTo(50.0);
        await Assert.That(reset.GetProperty("time").GetInt32()).IsEqualTo(1800);
        await Assert.That(reset.GetProperty("distance").GetDouble()).IsEqualTo(20.0);
        await Assert.That(_graphQl.IsNull(plainReset)).IsTrue();
    }

    [Test]
    public async Task MergedElapsedTimeReachesFromTheFirstStartToTheLastEnd()
    {
        var client = await CreateUserClientAsync();
        var start = DateTime.UtcNow.AddDays(-1);
        var first = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(date: start, time: 600, elapsedTime: 900)));
        var second = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(date: start.AddHours(1), time: 600, elapsedTime: 1000)));

        var merged = await MergeAsync(client, second, first);

        await Assert.That(merged.GetProperty("time").GetInt32()).IsEqualTo(1200);
        await Assert.That(merged.GetProperty("elapsedTime").GetInt32()).IsEqualTo(4600);
    }

    [Test]
    public async Task MergedElapsedTimeOfOverlappingOriginalsIsTheSummedTime()
    {
        var client = await CreateUserClientAsync();
        var start = DateTime.UtcNow.AddDays(-1);
        var first = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(date: start, time: 3600)));
        var second = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(date: start.AddMinutes(10), time: 3600)));

        var merged = await MergeAsync(client, first, second);

        await Assert.That(merged.GetProperty("elapsedTime").GetInt32()).IsEqualTo(7200);
    }

    [Test]
    public async Task ChangingTheMembershipOrResettingRecalculatesTheElapsedTime()
    {
        var client = await CreateUserClientAsync();
        var start = DateTime.UtcNow.AddDays(-1);
        var a = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(date: start, time: 600)));
        var b = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(date: start.AddHours(1), time: 600)));
        var c = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(date: start.AddHours(2), time: 600)));
        var merged = _domainGraphQl.Id(await MergeAsync(client, a, b));

        var added = (await _graphQl.DataAsync(client, Add, new { merge = merged, ids = new[] { c } })).GetProperty("addActivitiesToMerge");
        var removed = (await _graphQl.DataAsync(client, Remove, new { merge = merged, activity = c })).GetProperty("removeActivityFromMerge");
        await _graphQl.DataAsync(client, UpdateActivityMutation, new { id = merged, input = _domainGraphQl.ActivityInput(date: start, time: 1200) });
        var reset = (await _graphQl.DataAsync(client, Reset, new { id = merged })).GetProperty("resetMergedActivity");

        await Assert.That(added.GetProperty("elapsedTime").GetInt32()).IsEqualTo(7800);
        await Assert.That(removed.GetProperty("elapsedTime").GetInt32()).IsEqualTo(4200);
        await Assert.That(reset.GetProperty("elapsedTime").GetInt32()).IsEqualTo(4200);
    }

    [Test]
    public async Task AnOriginalCanBeUpdatedAndStaysHidden()
    {
        var client = await CreateUserClientAsync();
        var a = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(distance: 5)));
        var b = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(distance: 15)));
        var merged = _domainGraphQl.Id(await MergeAsync(client, a, b));

        var updated = (await _graphQl.DataAsync(client, UpdateActivityMutation, new { id = a, input = _domainGraphQl.ActivityInput(distance: 8) })).GetProperty("updateActivity");
        var node = (await _graphQl.DataAsync(client, Node, new { id = merged })).GetProperty("node");

        await Assert.That(updated.GetProperty("distance").GetDouble()).IsEqualTo(8.0);
        await Assert.That(node.GetProperty("distance").GetDouble()).IsEqualTo(20.0);
        await Assert.That(await ListedIdsAsync(client)).IsEquivalentTo([merged]);
    }

    [Test]
    public async Task AddingRecalculatesTheSumsAndCannotStealAnOriginal()
    {
        var client = await CreateUserClientAsync();
        var ids = new List<string>();
        for (var i = 0; i < 5; i++)
        {
            ids.Add(_domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(time: 600, distance: 5))));
        }

        var first = _domainGraphQl.Id(await MergeAsync(client, ids[0], ids[1]));
        await MergeAsync(client, ids[2], ids[3]);

        var added = (await _graphQl.DataAsync(client, Add, new { merge = first, ids = new[] { ids[4] } })).GetProperty("addActivitiesToMerge");
        var stolen = await _graphQl.PostAsync(client, Add, new { merge = first, ids = new[] { ids[2] } });

        await Assert.That(added.GetProperty("time").GetInt32()).IsEqualTo(1800);
        await Assert.That(added.GetProperty("mergedActivities").GetArrayLength()).IsEqualTo(3);
        await Assert.That(_graphQl.ErrorCodes(stolen)).Contains(DomainGraphQLException.ValidationCode);
    }

    [Test]
    public async Task EditsOfTheMergedActivityStayUntilTheMembershipChanges()
    {
        var client = await CreateUserClientAsync();
        var a = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(distance: 10)));
        var b = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(distance: 20)));
        var c = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(distance: 30)));
        var merged = _domainGraphQl.Id(await MergeAsync(client, a, b));

        await _graphQl.DataAsync(client, UpdateActivityMutation, new { id = merged, input = _domainGraphQl.ActivityInput(distance: 99) });
        var edited = (await _graphQl.DataAsync(client, Node, new { id = merged })).GetProperty("node");
        var added = (await _graphQl.DataAsync(client, Add, new { merge = merged, ids = new[] { c } })).GetProperty("addActivitiesToMerge");

        await Assert.That(edited.GetProperty("distance").GetDouble()).IsEqualTo(99.0);
        await Assert.That(added.GetProperty("distance").GetDouble()).IsEqualTo(60.0);
    }

    [Test]
    public async Task RemovingFromThreeKeepsTheMergeAndRemovingFromTwoSplitsIt()
    {
        var client = await CreateUserClientAsync();
        var a = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(distance: 10)));
        var b = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(distance: 20)));
        var c = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(distance: 30)));
        var merged = _domainGraphQl.Id(await MergeAsync(client, a, b, c));

        var kept = (await _graphQl.DataAsync(client, Remove, new { merge = merged, activity = c })).GetProperty("removeActivityFromMerge");
        var dissolved = (await _graphQl.DataAsync(client, Remove, new { merge = merged, activity = b })).GetProperty("removeActivityFromMerge");

        await Assert.That(kept.GetProperty("distance").GetDouble()).IsEqualTo(30.0);
        await Assert.That(kept.GetProperty("mergedActivities").GetArrayLength()).IsEqualTo(2);
        await Assert.That(_graphQl.IsNull(dissolved)).IsTrue();
        await Assert.That(_graphQl.IsNull((await _graphQl.DataAsync(client, Node, new { id = merged })).GetProperty("node"))).IsTrue();
        await Assert.That(await ListedIdsAsync(client)).IsEquivalentTo([a, b, c]);
    }

    [Test]
    public async Task SplitRemovesTheMergedActivityAndShowsTheOriginalsAgain()
    {
        var client = await CreateUserClientAsync();
        var a = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client));
        var b = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client));
        var merged = _domainGraphQl.Id(await MergeAsync(client, a, b));

        var result = (await _graphQl.DataAsync(client, Split, new { id = merged })).GetProperty("splitActivity");

        await Assert.That(result.GetString()).IsEqualTo(merged);
        await Assert.That(await ListedIdsAsync(client)).IsEquivalentTo([a, b]);
        var again = await MergeAsync(client, a, b);
        await Assert.That(again.GetProperty("mergedActivities").GetArrayLength()).IsEqualTo(2);
    }

    [Test]
    public async Task DeletingTheMergedActivityDeletesItsOriginalsToo()
    {
        var client = await CreateUserClientAsync();
        var a = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client));
        var b = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client));
        var merged = _domainGraphQl.Id(await MergeAsync(client, a, b));

        await _graphQl.DataAsync(client, DeleteActivityMutation, new { id = merged });

        await Assert.That(await ListedIdsAsync(client)).IsEmpty();
        await Assert.That(_graphQl.IsNull((await _graphQl.DataAsync(client, Node, new { id = a })).GetProperty("node"))).IsTrue();
        var c = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client));
        var d = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client));
        await Assert.That((await MergeAsync(client, c, d)).GetProperty("mergedActivities").GetArrayLength()).IsEqualTo(2);
    }

    [Test]
    public async Task ForeignMergeBehavesAsMissing()
    {
        var luca = await CreateUserClientAsync();
        var mia = await CreateUserClientAsync("mia@example.com");
        var merged = _domainGraphQl.Id(await MergeAsync(luca, _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(luca)), _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(luca))));
        var miasActivity = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(mia));

        var node = (await _graphQl.DataAsync(mia, Node, new { id = merged })).GetProperty("node");
        var add = (await _graphQl.DataAsync(mia, Add, new { merge = merged, ids = new[] { miasActivity } })).GetProperty("addActivitiesToMerge");
        var split = (await _graphQl.DataAsync(mia, Split, new { id = merged })).GetProperty("splitActivity");

        await Assert.That(_graphQl.IsNull(node)).IsTrue();
        await Assert.That(_graphQl.IsNull(add)).IsTrue();
        await Assert.That(_graphQl.IsNull(split)).IsTrue();
        await Assert.That((await _graphQl.DataAsync(luca, Node, new { id = merged })).GetProperty("node").GetProperty("mergedActivities").GetArrayLength())
            .IsEqualTo(2);
    }
}
