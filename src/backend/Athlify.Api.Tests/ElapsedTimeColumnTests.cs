using static Athlify.Api.Tests.DomainGraphQl;
using static Athlify.Api.Tests.GraphQl;

namespace Athlify.Api.Tests;

/// <summary>The elapsed time column of a merged activity in a relational database.</summary>
public class ElapsedTimeColumnTests
{
    [Test]
    public async Task MergeStoresTheElapsedTime()
    {
        await using var factory = new SqliteWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var start = DateTime.UtcNow.AddDays(-1);
        var first = await CreateActivityAsync(client, ActivityInput(date: start, time: 600));
        var second = await CreateActivityAsync(client, ActivityInput(date: start.AddHours(1), time: 600));

        var merged = (await DataAsync(client, """
            mutation($ids: [ID!]!) { mergeActivities(activityIds: $ids) { elapsedTime } }
            """, new { ids = new[] { Id(first), Id(second) } })).GetProperty("mergeActivities");

        await Assert.That(IsNull(first.GetProperty("elapsedTime"))).IsTrue();
        await Assert.That(merged.GetProperty("elapsedTime").GetInt32()).IsEqualTo(4200);
    }
}
