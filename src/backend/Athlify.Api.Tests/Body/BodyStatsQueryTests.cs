using TUnit.Assertions.Enums;
using static Athlify.Api.Tests.Infrastructure.BodyStatsGraphQl;

namespace Athlify.Api.Tests.Body;

[Category("#Unit")]
[Category("Domain")]
public class BodyStatsQueryTests : WebApiTestBase
{
    private readonly GraphQl _graphQl = new();
    private readonly BodyStatsGraphQl _bodyStatsGraphQl = new();

    [Test]
    public async Task ListIsEmptyWithoutData()
    {
        var data = await _graphQl.DataAsync(await CreateUserClientAsync(), ListQuery);

        await Assert.That(data.GetProperty("bodyStats").GetProperty("nodes").GetArrayLength()).IsEqualTo(0);
    }

    [Test]
    public async Task IdsAreGlobalIdsAndNodeResolvesTheSameEntry()
    {
        var client = await CreateUserClientAsync();
        var added = await _bodyStatsGraphQl.AddAsync(client, _bodyStatsGraphQl.Input(weight: 66.6));

        var listed = (await _graphQl.DataAsync(client, ListQuery)).GetProperty("bodyStats").GetProperty("nodes").EnumerateArray().Single();
        var id = listed.GetProperty("id").GetString()!;
        await Assert.That(id).IsEqualTo(added.GetProperty("id").GetString());
        await Assert.That(int.TryParse(id, out _)).IsFalse();

        var node = (await _graphQl.DataAsync(client, NodeQuery, new { id })).GetProperty("node");
        await Assert.That(node.GetProperty("weight").GetDouble()).IsEqualTo(66.6);
    }

    [Test]
    public async Task CommentsAreReturnedWithTheList()
    {
        var client = await CreateUserClientAsync();
        await _bodyStatsGraphQl.AddAsync(client, _bodyStatsGraphQl.Input(comment: "first"));

        var listed = (await _graphQl.DataAsync(client, ListQuery)).GetProperty("bodyStats").GetProperty("nodes").EnumerateArray().Single();

        await Assert.That(listed.GetProperty("comment").GetString()).IsEqualTo("first");
    }

    [Test]
    public async Task ListIsOrderedByDateDescending()
    {
        var client = await CreateUserClientAsync();
        var today = DateTime.UtcNow.Date;
        await _bodyStatsGraphQl.AddAsync(client, _bodyStatsGraphQl.Input(date: today.AddDays(-2), weight: 72));
        await _bodyStatsGraphQl.AddAsync(client, _bodyStatsGraphQl.Input(date: today, weight: 70));
        await _bodyStatsGraphQl.AddAsync(client, _bodyStatsGraphQl.Input(date: today.AddDays(-1), weight: 71));

        var weights = (await _graphQl.DataAsync(client, ListQuery)).GetProperty("bodyStats").GetProperty("nodes")
            .EnumerateArray().Select(e => e.GetProperty("weight").GetDouble()).ToList();

        await Assert.That(weights).IsEquivalentTo([70.0, 71.0, 72.0], CollectionOrdering.Matching);
    }

    [Test]
    public async Task ListIsAConnectionThatPagesWithoutSkippingOrRepeating()
    {
        var client = await CreateUserClientAsync();
        var sameDay = DateTime.UtcNow.Date;
        foreach (var weight in new[] { 70.0, 71.0, 72.0 })
        {
            await _bodyStatsGraphQl.AddAsync(client, _bodyStatsGraphQl.Input(date: sameDay, weight: weight));
        }

        const string page = """
            query($after: String) {
              bodyStats(first: 2, after: $after) {
                edges { cursor node { weight } }
                pageInfo { hasNextPage endCursor }
              }
            }
            """;
        var first = (await _graphQl.DataAsync(client, page)).GetProperty("bodyStats");
        var cursor = first.GetProperty("pageInfo").GetProperty("endCursor").GetString();
        var second = (await _graphQl.DataAsync(client, page, new { after = cursor })).GetProperty("bodyStats");

        var weights = first.GetProperty("edges").EnumerateArray()
            .Concat(second.GetProperty("edges").EnumerateArray())
            .Select(e => e.GetProperty("node").GetProperty("weight").GetDouble()).ToList();
        await Assert.That(first.GetProperty("pageInfo").GetProperty("hasNextPage").GetBoolean()).IsTrue();
        await Assert.That(second.GetProperty("pageInfo").GetProperty("hasNextPage").GetBoolean()).IsFalse();
        await Assert.That(weights.Distinct().Count()).IsEqualTo(3);
    }

    [Test]
    public async Task ListPagesAcrossTheConfiguredPageSize()
    {
        var client = await CreateUserClientAsync();
        var sameDay = DateTime.UtcNow.Date;
        const int totalEntries = 205;

        foreach (var weight in Enumerable.Range(0, totalEntries))
        {
            await _bodyStatsGraphQl.AddAsync(client, _bodyStatsGraphQl.Input(date: sameDay, weight: weight + 50));
        }

        const string page = """
            query($after: String) {
              bodyStats(first: 200, after: $after) {
                edges { node { weight } }
                pageInfo { hasNextPage endCursor }
              }
            }
            """;

        var allWeights = new List<double>();
        string? cursor = null;
        var pageCount = 0;
        bool hasNext;

        do
        {
            var result = (await _graphQl.DataAsync(client, page, new { after = cursor })).GetProperty("bodyStats");
            allWeights.AddRange(result.GetProperty("edges").EnumerateArray()
                .Select(edge => edge.GetProperty("node").GetProperty("weight").GetDouble()));
            cursor = result.GetProperty("pageInfo").GetProperty("endCursor").GetString();
            hasNext = result.GetProperty("pageInfo").GetProperty("hasNextPage").GetBoolean();
            pageCount++;
        } while (hasNext);

        await Assert.That(pageCount).IsEqualTo(2);
        await Assert.That(allWeights.Count).IsEqualTo(totalEntries);
        await Assert.That(allWeights.Distinct().Count()).IsEqualTo(totalEntries);
    }
}
