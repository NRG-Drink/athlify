using Athlify.Api.Domain.Common;

namespace Athlify.Api.Tests;

/// <summary>The same isolation rules for tags, bicycles and activities.</summary>
[Category("#Unit")]
[Category("Auth")]
public class DomainOwnershipTests : WebApiTestBase
{
    private readonly DomainGraphQl _domainGraphQl = new();
    private readonly GraphQl _graphQl = new();

    [Test]
    public async Task ListsShowOnlyOwnRecords()
    {
        var luca = await CreateUserClientAsync("luca@example.com");
        var mia = await CreateUserClientAsync("mia@example.com");
        var tag = _domainGraphQl.Id(await _domainGraphQl.CreateTagAsync(luca, "race"));
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(luca));
        await _domainGraphQl.CreateActivityAsync(luca, _domainGraphQl.ActivityInput(bikeId: bike, tagIds: [tag]));

        var data = await _graphQl.DataAsync(mia, "query { tags { nodes { id } } bikes { nodes { id } } activities { nodes { id } } }");

        foreach (var field in new[] { "tags", "bikes", "activities" })
        {
            await Assert.That(_graphQl.Nodes(data, field).Count).IsEqualTo(0);
        }
    }

    [Test]
    public async Task ForeignRecordsBehaveAsMissing()
    {
        var luca = await CreateUserClientAsync("luca@example.com");
        var mia = await CreateUserClientAsync("mia@example.com");
        var tag = _domainGraphQl.Id(await _domainGraphQl.CreateTagAsync(luca, "race"));
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(luca));
        var activity = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(luca));

        var data = await _graphQl.DataAsync(mia, """
            mutation($tag: ID!, $bike: ID!, $activity: ID!) {
              updateTag(id: $tag, tag: { name: "mine" }) { id }
              deleteTag(id: $tag)
              deleteBike(id: $bike)
              deleteActivity(id: $activity)
            }
            """, new { tag, bike, activity });
        const string nodes = "query($ids: [ID!]!) { nodes(ids: $ids) { id } }";
        var stillThere = (await _graphQl.DataAsync(luca, nodes, new { ids = new[] { tag, bike, activity } })).GetProperty("nodes");

        foreach (var field in new[] { "updateTag", "deleteTag", "deleteBike", "deleteActivity" })
        {
            await Assert.That(_graphQl.IsNull(data.GetProperty(field))).IsTrue();
        }

        await Assert.That(stillThere.EnumerateArray().Count(n => !_graphQl.IsNull(n))).IsEqualTo(3);
    }

    [Test]
    public async Task LinkingAForeignTagOrBicycleIsRejected()
    {
        var luca = await CreateUserClientAsync("luca@example.com");
        var mia = await CreateUserClientAsync("mia@example.com");
        var lucasTag = _domainGraphQl.Id(await _domainGraphQl.CreateTagAsync(luca, "race"));
        var lucasBike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(luca));

        var withTag = await _graphQl.PostAsync(mia, DomainGraphQl.CreateActivityMutation,
            new { input = _domainGraphQl.ActivityInput(tagIds: [lucasTag]) });
        var withBike = await _graphQl.PostAsync(mia, DomainGraphQl.CreateActivityMutation,
            new { input = _domainGraphQl.ActivityInput(bikeId: lucasBike) });
        var bikeWithTag = await _graphQl.PostAsync(mia, DomainGraphQl.CreateBikeMutation,
            new { input = _domainGraphQl.BikeInput(tagIds: [lucasTag]) });

        await Assert.That(_graphQl.ErrorCodes(withTag)).Contains(DomainGraphQLException.ValidationCode);
        await Assert.That(_graphQl.ErrorCodes(withBike)).Contains(DomainGraphQLException.ValidationCode);
        await Assert.That(_graphQl.ErrorCodes(bikeWithTag)).Contains(DomainGraphQLException.ValidationCode);
        var miasData = await _graphQl.DataAsync(mia, "query { bikes { nodes { id } } activities { nodes { id } } }");
        await Assert.That(_graphQl.Nodes(miasData, "activities").Count).IsEqualTo(0);
        await Assert.That(_graphQl.Nodes(miasData, "bikes").Count).IsEqualTo(0);
    }
}
