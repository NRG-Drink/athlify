using Athlify.Api.Domain.Common;
using static Athlify.Api.Tests.GraphQl;

namespace Athlify.Api.Tests;

/// <summary>The same isolation rules for tags, bicycles and activities.</summary>
public class DomainOwnershipTests : WebApiTestBase
{
    [Test]
    public async Task ListsShowOnlyOwnRecords()
    {
        var luca = await CreateUserClientAsync("luca@example.com");
        var mia = await CreateUserClientAsync("mia@example.com");
        var tag = DomainGraphQl.Id(await DomainGraphQl.CreateTagAsync(luca, "race"));
        var bike = DomainGraphQl.Id(await DomainGraphQl.CreateBikeAsync(luca));
        await DomainGraphQl.CreateActivityAsync(luca, DomainGraphQl.ActivityInput(bikeId: bike, tagIds: [tag]));

        var data = await DataAsync(mia, "query { tags { nodes { id } } bikes { nodes { id } } activities { nodes { id } } }");

        foreach (var field in new[] { "tags", "bikes", "activities" })
        {
            await Assert.That(Nodes(data, field).Count).IsEqualTo(0);
        }
    }

    [Test]
    public async Task ForeignRecordsBehaveAsMissing()
    {
        var luca = await CreateUserClientAsync("luca@example.com");
        var mia = await CreateUserClientAsync("mia@example.com");
        var tag = DomainGraphQl.Id(await DomainGraphQl.CreateTagAsync(luca, "race"));
        var bike = DomainGraphQl.Id(await DomainGraphQl.CreateBikeAsync(luca));
        var activity = DomainGraphQl.Id(await DomainGraphQl.CreateActivityAsync(luca));

        var data = await DataAsync(mia, """
            mutation($tag: ID!, $bike: ID!, $activity: ID!) {
              updateTag(id: $tag, tag: { name: "mine" }) { id }
              deleteTag(id: $tag)
              deleteBike(id: $bike)
              deleteActivity(id: $activity)
            }
            """, new { tag, bike, activity });
        const string nodes = "query($ids: [ID!]!) { nodes(ids: $ids) { id } }";
        var stillThere = (await DataAsync(luca, nodes, new { ids = new[] { tag, bike, activity } })).GetProperty("nodes");

        foreach (var field in new[] { "updateTag", "deleteTag", "deleteBike", "deleteActivity" })
        {
            await Assert.That(IsNull(data.GetProperty(field))).IsTrue();
        }

        await Assert.That(stillThere.EnumerateArray().Count(n => !IsNull(n))).IsEqualTo(3);
    }

    [Test]
    public async Task LinkingAForeignTagOrBicycleIsRejected()
    {
        var luca = await CreateUserClientAsync("luca@example.com");
        var mia = await CreateUserClientAsync("mia@example.com");
        var lucasTag = DomainGraphQl.Id(await DomainGraphQl.CreateTagAsync(luca, "race"));
        var lucasBike = DomainGraphQl.Id(await DomainGraphQl.CreateBikeAsync(luca));

        var withTag = await PostAsync(mia, DomainGraphQl.CreateActivityMutation,
            new { input = DomainGraphQl.ActivityInput(tagIds: [lucasTag]) });
        var withBike = await PostAsync(mia, DomainGraphQl.CreateActivityMutation,
            new { input = DomainGraphQl.ActivityInput(bikeId: lucasBike) });
        var bikeWithTag = await PostAsync(mia, DomainGraphQl.CreateBikeMutation,
            new { input = DomainGraphQl.BikeInput(tagIds: [lucasTag]) });

        await Assert.That(ErrorCodes(withTag)).Contains(DomainErrors.ValidationCode);
        await Assert.That(ErrorCodes(withBike)).Contains(DomainErrors.ValidationCode);
        await Assert.That(ErrorCodes(bikeWithTag)).Contains(DomainErrors.ValidationCode);
        var miasData = await DataAsync(mia, "query { bikes { nodes { id } } activities { nodes { id } } }");
        await Assert.That(Nodes(miasData, "activities").Count).IsEqualTo(0);
        await Assert.That(Nodes(miasData, "bikes").Count).IsEqualTo(0);
    }
}
