using Athlify.Api.Domain.Common;
using TUnit.Assertions.Enums;
using static Athlify.Api.Tests.Infrastructure.DomainGraphQl;

namespace Athlify.Api.Tests.Tags;

[Category("#Unit")]
[Category("Domain")]
public class TagTests : WebApiTestBase
{
    private readonly GraphQl _graphQl = new();
    private readonly DomainGraphQl _domainGraphQl = new();

    private const string TagsQuery = "query { tags { nodes { id name } } }";
    private const string UpdateTag = "mutation($id: ID!, $name: String!) { updateTag(id: $id, tag: { name: $name }) { id name } }";
    private const string DeleteTag = "mutation($id: ID!) { deleteTag(id: $id) }";

    [Test]
    public async Task CreateRenameAndDelete()
    {
        var client = await CreateUserClientAsync();
        var id = _domainGraphQl.Id(await _domainGraphQl.CreateTagAsync(client, "  race  "));

        var renamed = (await _graphQl.DataAsync(client, UpdateTag, new { id, name = "racing" })).GetProperty("updateTag");
        var deleted = (await _graphQl.DataAsync(client, DeleteTag, new { id })).GetProperty("deleteTag");
        var again = (await _graphQl.DataAsync(client, DeleteTag, new { id })).GetProperty("deleteTag");

        await Assert.That(renamed.GetProperty("name").GetString()).IsEqualTo("racing");
        await Assert.That(deleted.GetString()).IsEqualTo(id);
        await Assert.That(_graphQl.IsNull(again)).IsTrue();
        await Assert.That(_graphQl.Nodes(await _graphQl.DataAsync(client, TagsQuery), "tags").Count).IsEqualTo(0);
    }

    [Test]
    public async Task ATagKeepsTheChosenColourUntilItIsCleared()
    {
        var client = await CreateUserClientAsync();
        var id = _domainGraphQl.Id((await _graphQl.DataAsync(client, "mutation { createTag(tag: { name: \"race\", color: RED }) { id color } }"))
            .GetProperty("createTag"));
        const string update = "mutation($id: ID!, $color: TagColor) { updateTag(id: $id, tag: { name: \"race\", color: $color }) { color } }";

        var changed = (await _graphQl.DataAsync(client, update, new { id, color = "TEAL" })).GetProperty("updateTag");
        var cleared = (await _graphQl.DataAsync(client, update, new { id, color = (string?)null })).GetProperty("updateTag");

        await Assert.That(changed.GetProperty("color").GetString()).IsEqualTo("TEAL");
        await Assert.That(_graphQl.IsNull(cleared.GetProperty("color"))).IsTrue();
    }

    [Test]
    public async Task NamesAreTrimmedAndTagsAreListedAlphabetically()
    {
        var client = await CreateUserClientAsync();
        foreach (var name in new[] { "winter", "  alps ", "race" })
        {
            await _domainGraphQl.CreateTagAsync(client, name);
        }

        var names = _graphQl.Nodes(await _graphQl.DataAsync(client, TagsQuery), "tags").Select(t => t.GetProperty("name").GetString()!).ToList();

        await Assert.That(names).IsEquivalentTo(["alps", "race", "winter"], CollectionOrdering.Matching);
    }

    [Test]
    public async Task DuplicateNameIsRejectedIgnoringCaseButAllowedForAnotherUser()
    {
        var luca = await CreateUserClientAsync("luca@example.com");
        var mia = await CreateUserClientAsync("mia@example.com");
        await _domainGraphQl.CreateTagAsync(luca, "Race");
        var other = _domainGraphQl.Id(await _domainGraphQl.CreateTagAsync(luca, "Rain"));

        var duplicate = await _graphQl.PostAsync(luca, "mutation { createTag(tag: { name: \" race \" }) { id } }");
        var renameToDuplicate = await _graphQl.PostAsync(luca, UpdateTag, new { id = other, name = "RACE" });
        var forMia = await _domainGraphQl.CreateTagAsync(mia, "race");

        await Assert.That(_graphQl.ErrorCodes(duplicate)).Contains(DomainGraphQLException.ValidationCode);
        await Assert.That(_graphQl.ErrorCodes(renameToDuplicate)).Contains(DomainGraphQLException.ValidationCode);
        await Assert.That(forMia.GetProperty("name").GetString()).IsEqualTo("race");
    }

    [Test]
    [Arguments("")]
    [Arguments("   ")]
    [Arguments("this tag name is far too long to be a useful label at all")]
    public async Task InvalidNameIsRejected(string name)
    {
        var client = await CreateUserClientAsync();

        var root = await _graphQl.PostAsync(client, "mutation($name: String!) { createTag(tag: { name: $name }) { id } }", new { name });

        await Assert.That(_graphQl.ErrorCodes(root)).Contains(DomainGraphQLException.ValidationCode);
    }

    [Test]
    public async Task DeleteKeepsTaggedRecordsIncludingSoftDeletedActivities()
    {
        var client = await CreateUserClientAsync();
        var tag = _domainGraphQl.Id(await _domainGraphQl.CreateTagAsync(client, "race"));
        var kept = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(tagIds: [tag])));
        var softDeleted = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(tagIds: [tag])));
        var bikeId = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client, _domainGraphQl.BikeInput(tagIds: [tag])));
        await _graphQl.DataAsync(client, DeleteActivityMutation, new { id = softDeleted });

        await _graphQl.DataAsync(client, DeleteTag, new { id = tag });

        var activity = (await _graphQl.DataAsync(client, ActivityNodeQuery, new { id = kept })).GetProperty("node");
        var bike = (await _graphQl.DataAsync(client, "query($id: ID!) { node(id: $id) { ... on Bike { tags { id } } } }", new { id = bikeId }))
            .GetProperty("node");
        await Assert.That(_domainGraphQl.TagNames(activity)).IsEmpty();
        await Assert.That(bike.GetProperty("tags").GetArrayLength()).IsEqualTo(0);
    }
}
