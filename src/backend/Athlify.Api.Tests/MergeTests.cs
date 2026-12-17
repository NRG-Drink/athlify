using System.Text.Json;
using Athlify.Api.Domain.Common;
using Athlify.Model.Activities;
using static Athlify.Api.Tests.DomainGraphQl;
using static Athlify.Api.Tests.GraphQl;

namespace Athlify.Api.Tests;

public class MergeTests : WebApiTestBase
{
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

    private static async Task<JsonElement> MergeAsync(HttpClient client, params string[] ids) =>
        (await DataAsync(client, Merge, new { ids })).GetProperty("mergeActivities");

    private static async Task<IReadOnlyList<string>> ListedIdsAsync(HttpClient client) =>
        Ids(Nodes(await DataAsync(client, ActivitiesQuery), "activities"));

    [Test]
    public async Task MergingCreatesOneListedActivityWithTheSumsAndHidesTheOriginals()
    {
        var client = await CreateUserClientAsync();
        var start = DateTime.UtcNow.AddDays(-1);
        var first = Id(await CreateActivityAsync(client, ActivityInput(date: start, time: 3600, distance: 30, elevationGain: 400, heartRateMin: 90, heartRateMax: 150, heartRateAverage: 120)));
        var second = Id(await CreateActivityAsync(client, ActivityInput(date: start.AddHours(3), time: 1800, distance: 12.5, heartRateMin: 85, heartRateMax: 170, heartRateAverage: 150)));

        var merged = await MergeAsync(client, second, first);

        await Assert.That(merged.GetProperty("source").GetString()).IsEqualTo("MERGED");
        await Assert.That(merged.GetProperty("date").GetDateTime()).IsEqualTo(start);
        await Assert.That(merged.GetProperty("time").GetInt32()).IsEqualTo(5400);
        await Assert.That(merged.GetProperty("distance").GetDouble()).IsEqualTo(42.5);
        await Assert.That(merged.GetProperty("elevationGain").GetDouble()).IsEqualTo(400.0);
        await Assert.That(IsNull(merged.GetProperty("tss"))).IsTrue();
        await Assert.That(merged.GetProperty("heartRateMin").GetInt32()).IsEqualTo(85);
        await Assert.That(merged.GetProperty("heartRateMax").GetInt32()).IsEqualTo(170);
        await Assert.That(merged.GetProperty("heartRateAverage").GetInt32()).IsEqualTo(130);
        await Assert.That(Ids(merged.GetProperty("mergedActivities").EnumerateArray())).IsEquivalentTo(new[] { first, second });
        await Assert.That(await ListedIdsAsync(client)).IsEquivalentTo(new[] { Id(merged) });
        await Assert.That(IsNull((await DataAsync(client, Node, new { id = first })).GetProperty("node"))).IsTrue();
    }

    [Test]
    public async Task MergedActivityStartsWithTheFirstOriginalsFields()
    {
        var client = await CreateUserClientAsync();
        var bike = Id(await CreateBikeAsync(client));
        var tag = Id(await CreateTagAsync(client, "Tour"));
        var start = DateTime.UtcNow.AddDays(-1);
        var first = Id(await CreateActivityAsync(client, ActivityInput(date: start, typeId: await CreateActivityTypeAsync(client, "Gravel"), bikeId: bike, name: "Alpine tour", tagIds: tag)));
        var second = Id(await CreateActivityAsync(client, ActivityInput(date: start.AddHours(2), name: "Second")));

        var merged = await MergeAsync(client, first, second);

        var node = (await DataAsync(client, $$"""
            query($id: ID!) { node(id: $id) { ... on Activity { type { name } name bike { id } tags { id } } } }
            """, new { id = Id(merged) })).GetProperty("node");
        await Assert.That(TypeName(node)).IsEqualTo("Gravel");
        await Assert.That(node.GetProperty("name").GetString()).IsEqualTo("Alpine tour");
        await Assert.That(Id(node.GetProperty("bike"))).IsEqualTo(bike);
        await Assert.That(Ids(node.GetProperty("tags").EnumerateArray())).IsEquivalentTo(new[] { tag });
    }

    [Test]
    public async Task MergingRejectsInvalidOriginals()
    {
        var client = await CreateUserClientAsync();
        var other = await CreateUserClientAsync("mia@example.com");
        var a = Id(await CreateActivityAsync(client));
        var b = Id(await CreateActivityAsync(client));
        var c = Id(await CreateActivityAsync(client));
        var deleted = Id(await CreateActivityAsync(client));
        var foreign = Id(await CreateActivityAsync(other));
        await DataAsync(client, DeleteActivityMutation, new { id = deleted });
        var merged = Id(await MergeAsync(client, a, b));

        foreach (var ids in new[] { new[] { c }, new[] { c, c }, new[] { c, deleted }, new[] { c, foreign }, new[] { c, a } })
        {
            var root = await PostAsync(client, Merge, new { ids });
            await Assert.That(ErrorCodes(root)).Contains(DomainErrors.ValidationCode);
        }

        await Assert.That(await ListedIdsAsync(client)).IsEquivalentTo(new[] { c, merged });
    }

    [Test]
    public async Task MergingAMergedActivityWithAnotherMergesTheOriginalsFlat()
    {
        var client = await CreateUserClientAsync();
        var a = Id(await CreateActivityAsync(client, ActivityInput(time: 600, distance: 5)));
        var b = Id(await CreateActivityAsync(client, ActivityInput(time: 600, distance: 5)));
        var c = Id(await CreateActivityAsync(client, ActivityInput(time: 600, distance: 5)));
        var d = Id(await CreateActivityAsync(client, ActivityInput(time: 600, distance: 5)));
        var first = Id(await MergeAsync(client, a, b));
        var second = Id(await MergeAsync(client, c, d));
        await DataAsync(client, UpdateActivityMutation, new { id = first, input = ActivityInput(distance: 99) });

        var flat = await MergeAsync(client, first, second);

        await Assert.That(flat.GetProperty("time").GetInt32()).IsEqualTo(2400);
        await Assert.That(flat.GetProperty("distance").GetDouble()).IsEqualTo(20.0);
        await Assert.That(Ids(flat.GetProperty("mergedActivities").EnumerateArray())).IsEquivalentTo(new[] { a, b, c, d });
        await Assert.That(await ListedIdsAsync(client)).IsEquivalentTo(new[] { Id(flat) });
    }

    [Test]
    public async Task MergingAMergedActivityWithAPlainOneAndAddingMergesItToo()
    {
        var client = await CreateUserClientAsync();
        var ids = new List<string>();
        for (var i = 0; i < 5; i++)
            ids.Add(Id(await CreateActivityAsync(client, ActivityInput(time: 600, distance: 5))));
        var first = Id(await MergeAsync(client, ids[0], ids[1]));
        var second = Id(await MergeAsync(client, ids[2], ids[3]));

        var withPlain = await MergeAsync(client, first, ids[4]);
        var added = (await DataAsync(client, Add, new { merge = Id(withPlain), ids = new[] { second } })).GetProperty("addActivitiesToMerge");
        var self = await PostAsync(client, Add, new { merge = Id(withPlain), ids = new[] { Id(withPlain) } });

        await Assert.That(withPlain.GetProperty("mergedActivities").GetArrayLength()).IsEqualTo(3);
        await Assert.That(added.GetProperty("mergedActivities").GetArrayLength()).IsEqualTo(5);
        await Assert.That(added.GetProperty("time").GetInt32()).IsEqualTo(3000);
        await Assert.That(ErrorCodes(self)).Contains(DomainErrors.ValidationCode);
        await Assert.That(await ListedIdsAsync(client)).IsEquivalentTo(new[] { Id(withPlain) });
    }

    [Test]
    public async Task ResettingCalculatesTheValuesFromTheOriginalsAgain()
    {
        var client = await CreateUserClientAsync();
        var a = Id(await CreateActivityAsync(client, ActivityInput(time: 600, distance: 5, tss: 20)));
        var b = Id(await CreateActivityAsync(client, ActivityInput(time: 1200, distance: 15, tss: 30)));
        var merged = Id(await MergeAsync(client, a, b));
        var edited = (await DataAsync(client, UpdateActivityMutation, new { id = merged, input = ActivityInput(time: 5, distance: 99, tss: 80) })).GetProperty("updateActivity");

        var reset = (await DataAsync(client, Reset, new { id = merged })).GetProperty("resetMergedActivity");
        var plainReset = (await DataAsync(client, Reset, new { id = a })).GetProperty("resetMergedActivity");

        await Assert.That(edited.GetProperty("tss").GetDouble()).IsEqualTo(80.0);
        await Assert.That(reset.GetProperty("tss").GetDouble()).IsEqualTo(50.0);
        await Assert.That(reset.GetProperty("time").GetInt32()).IsEqualTo(1800);
        await Assert.That(reset.GetProperty("distance").GetDouble()).IsEqualTo(20.0);
        await Assert.That(IsNull(plainReset)).IsTrue();
    }

    [Test]
    public async Task MergedElapsedTimeReachesFromTheFirstStartToTheLastEnd()
    {
        var client = await CreateUserClientAsync();
        var start = DateTime.UtcNow.AddDays(-1);
        var first = Id(await CreateActivityAsync(client, ActivityInput(date: start, time: 600, elapsedTime: 900)));
        var second = Id(await CreateActivityAsync(client, ActivityInput(date: start.AddHours(1), time: 600, elapsedTime: 1000)));

        var merged = await MergeAsync(client, second, first);

        await Assert.That(merged.GetProperty("time").GetInt32()).IsEqualTo(1200);
        await Assert.That(merged.GetProperty("elapsedTime").GetInt32()).IsEqualTo(4600);
    }

    [Test]
    public async Task MergedElapsedTimeOfOverlappingOriginalsIsTheSummedTime()
    {
        var client = await CreateUserClientAsync();
        var start = DateTime.UtcNow.AddDays(-1);
        var first = Id(await CreateActivityAsync(client, ActivityInput(date: start, time: 3600)));
        var second = Id(await CreateActivityAsync(client, ActivityInput(date: start.AddMinutes(10), time: 3600)));

        var merged = await MergeAsync(client, first, second);

        await Assert.That(merged.GetProperty("elapsedTime").GetInt32()).IsEqualTo(7200);
    }

    [Test]
    public async Task ChangingTheMembershipOrResettingRecalculatesTheElapsedTime()
    {
        var client = await CreateUserClientAsync();
        var start = DateTime.UtcNow.AddDays(-1);
        var a = Id(await CreateActivityAsync(client, ActivityInput(date: start, time: 600)));
        var b = Id(await CreateActivityAsync(client, ActivityInput(date: start.AddHours(1), time: 600)));
        var c = Id(await CreateActivityAsync(client, ActivityInput(date: start.AddHours(2), time: 600)));
        var merged = Id(await MergeAsync(client, a, b));

        var added = (await DataAsync(client, Add, new { merge = merged, ids = new[] { c } })).GetProperty("addActivitiesToMerge");
        var removed = (await DataAsync(client, Remove, new { merge = merged, activity = c })).GetProperty("removeActivityFromMerge");
        await DataAsync(client, UpdateActivityMutation, new { id = merged, input = ActivityInput(date: start, time: 1200) });
        var reset = (await DataAsync(client, Reset, new { id = merged })).GetProperty("resetMergedActivity");

        await Assert.That(added.GetProperty("elapsedTime").GetInt32()).IsEqualTo(7800);
        await Assert.That(removed.GetProperty("elapsedTime").GetInt32()).IsEqualTo(4200);
        await Assert.That(reset.GetProperty("elapsedTime").GetInt32()).IsEqualTo(4200);
    }

    [Test]
    public async Task AnOriginalCanBeUpdatedAndStaysHidden()
    {
        var client = await CreateUserClientAsync();
        var a = Id(await CreateActivityAsync(client, ActivityInput(distance: 5)));
        var b = Id(await CreateActivityAsync(client, ActivityInput(distance: 15)));
        var merged = Id(await MergeAsync(client, a, b));

        var updated = (await DataAsync(client, UpdateActivityMutation, new { id = a, input = ActivityInput(distance: 8) })).GetProperty("updateActivity");
        var node = (await DataAsync(client, Node, new { id = merged })).GetProperty("node");

        await Assert.That(updated.GetProperty("distance").GetDouble()).IsEqualTo(8.0);
        await Assert.That(node.GetProperty("distance").GetDouble()).IsEqualTo(20.0);
        await Assert.That(await ListedIdsAsync(client)).IsEquivalentTo(new[] { merged });
    }

    [Test]
    public async Task AddingRecalculatesTheSumsAndCannotStealAnOriginal()
    {
        var client = await CreateUserClientAsync();
        var ids = new List<string>();
        for (var i = 0; i < 5; i++)
            ids.Add(Id(await CreateActivityAsync(client, ActivityInput(time: 600, distance: 5))));
        var first = Id(await MergeAsync(client, ids[0], ids[1]));
        await MergeAsync(client, ids[2], ids[3]);

        var added = (await DataAsync(client, Add, new { merge = first, ids = new[] { ids[4] } })).GetProperty("addActivitiesToMerge");
        var stolen = await PostAsync(client, Add, new { merge = first, ids = new[] { ids[2] } });

        await Assert.That(added.GetProperty("time").GetInt32()).IsEqualTo(1800);
        await Assert.That(added.GetProperty("mergedActivities").GetArrayLength()).IsEqualTo(3);
        await Assert.That(ErrorCodes(stolen)).Contains(DomainErrors.ValidationCode);
    }

    [Test]
    public async Task EditsOfTheMergedActivityStayUntilTheMembershipChanges()
    {
        var client = await CreateUserClientAsync();
        var a = Id(await CreateActivityAsync(client, ActivityInput(distance: 10)));
        var b = Id(await CreateActivityAsync(client, ActivityInput(distance: 20)));
        var c = Id(await CreateActivityAsync(client, ActivityInput(distance: 30)));
        var merged = Id(await MergeAsync(client, a, b));

        await DataAsync(client, UpdateActivityMutation, new { id = merged, input = ActivityInput(distance: 99) });
        var edited = (await DataAsync(client, Node, new { id = merged })).GetProperty("node");
        var added = (await DataAsync(client, Add, new { merge = merged, ids = new[] { c } })).GetProperty("addActivitiesToMerge");

        await Assert.That(edited.GetProperty("distance").GetDouble()).IsEqualTo(99.0);
        await Assert.That(added.GetProperty("distance").GetDouble()).IsEqualTo(60.0);
    }

    [Test]
    public async Task RemovingFromThreeKeepsTheMergeAndRemovingFromTwoSplitsIt()
    {
        var client = await CreateUserClientAsync();
        var a = Id(await CreateActivityAsync(client, ActivityInput(distance: 10)));
        var b = Id(await CreateActivityAsync(client, ActivityInput(distance: 20)));
        var c = Id(await CreateActivityAsync(client, ActivityInput(distance: 30)));
        var merged = Id(await MergeAsync(client, a, b, c));

        var kept = (await DataAsync(client, Remove, new { merge = merged, activity = c })).GetProperty("removeActivityFromMerge");
        var dissolved = (await DataAsync(client, Remove, new { merge = merged, activity = b })).GetProperty("removeActivityFromMerge");

        await Assert.That(kept.GetProperty("distance").GetDouble()).IsEqualTo(30.0);
        await Assert.That(kept.GetProperty("mergedActivities").GetArrayLength()).IsEqualTo(2);
        await Assert.That(IsNull(dissolved)).IsTrue();
        await Assert.That(IsNull((await DataAsync(client, Node, new { id = merged })).GetProperty("node"))).IsTrue();
        await Assert.That(await ListedIdsAsync(client)).IsEquivalentTo(new[] { a, b, c });
    }

    [Test]
    public async Task SplitRemovesTheMergedActivityAndShowsTheOriginalsAgain()
    {
        var client = await CreateUserClientAsync();
        var a = Id(await CreateActivityAsync(client));
        var b = Id(await CreateActivityAsync(client));
        var merged = Id(await MergeAsync(client, a, b));

        var result = (await DataAsync(client, Split, new { id = merged })).GetProperty("splitActivity");

        await Assert.That(result.GetString()).IsEqualTo(merged);
        await Assert.That(await ListedIdsAsync(client)).IsEquivalentTo(new[] { a, b });
        var again = await MergeAsync(client, a, b);
        await Assert.That(again.GetProperty("mergedActivities").GetArrayLength()).IsEqualTo(2);
    }

    [Test]
    public async Task DeletingTheMergedActivityDeletesItsOriginalsToo()
    {
        var client = await CreateUserClientAsync();
        var a = Id(await CreateActivityAsync(client));
        var b = Id(await CreateActivityAsync(client));
        var merged = Id(await MergeAsync(client, a, b));

        await DataAsync(client, DeleteActivityMutation, new { id = merged });

        await Assert.That(await ListedIdsAsync(client)).IsEmpty();
        await Assert.That(IsNull((await DataAsync(client, Node, new { id = a })).GetProperty("node"))).IsTrue();
        var c = Id(await CreateActivityAsync(client));
        var d = Id(await CreateActivityAsync(client));
        await Assert.That((await MergeAsync(client, c, d)).GetProperty("mergedActivities").GetArrayLength()).IsEqualTo(2);
    }

    [Test]
    public async Task ForeignMergeBehavesAsMissing()
    {
        var luca = await CreateUserClientAsync();
        var mia = await CreateUserClientAsync("mia@example.com");
        var merged = Id(await MergeAsync(luca, Id(await CreateActivityAsync(luca)), Id(await CreateActivityAsync(luca))));
        var miasActivity = Id(await CreateActivityAsync(mia));

        var node = (await DataAsync(mia, Node, new { id = merged })).GetProperty("node");
        var add = (await DataAsync(mia, Add, new { merge = merged, ids = new[] { miasActivity } })).GetProperty("addActivitiesToMerge");
        var split = (await DataAsync(mia, Split, new { id = merged })).GetProperty("splitActivity");

        await Assert.That(IsNull(node)).IsTrue();
        await Assert.That(IsNull(add)).IsTrue();
        await Assert.That(IsNull(split)).IsTrue();
        await Assert.That((await DataAsync(luca, Node, new { id = merged })).GetProperty("node").GetProperty("mergedActivities").GetArrayLength())
            .IsEqualTo(2);
    }
}
