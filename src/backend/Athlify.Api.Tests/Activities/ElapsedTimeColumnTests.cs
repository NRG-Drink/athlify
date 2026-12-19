namespace Athlify.Api.Tests.Activities;

/// <summary>The elapsed time column of a merged activity in a relational database.</summary>
[Category("#Unit")]
[Category("Domain")]
public class ElapsedTimeColumnTests
{
    private readonly GraphQl _graphQl = new();
    private readonly DomainGraphQl _domainGraphQl = new();

    [Test]
    public async Task MergeStoresTheElapsedTime()
    {
        await using var factory = new SqliteWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var start = DateTime.UtcNow.AddDays(-1);
        var first = await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(date: start, time: 600));
        var second = await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(date: start.AddHours(1), time: 600));

        var merged = (await _graphQl.DataAsync(client, """
            mutation($ids: [ID!]!) { mergeActivities(activityIds: $ids) { elapsedTime } }
            """, new { ids = new[] { _domainGraphQl.Id(first), _domainGraphQl.Id(second) } })).GetProperty("mergeActivities");

        await Assert.That(_graphQl.IsNull(first.GetProperty("elapsedTime"))).IsTrue();
        await Assert.That(merged.GetProperty("elapsedTime").GetInt32()).IsEqualTo(4200);
    }
}
