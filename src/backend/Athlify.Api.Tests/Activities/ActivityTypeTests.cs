using Athlify.Api.Domain.Common;
using TUnit.Assertions.Enums;
using static Athlify.Api.Tests.Infrastructure.DomainGraphQl;

namespace Athlify.Api.Tests.Activities;

[Category("#Unit")]
[Category("Domain")]
public class ActivityTypeTests : WebApiTestBase
{
    private readonly GraphQl _graphQl = new();
    private readonly DomainGraphQl _domainGraphQl = new();

    private const string TypesQuery = "query { activityTypes { nodes { id name activityCount } } }";
    private const string ColorsQuery = "query { activityTypes { nodes { color } } }";
    private const string UpdateType = "mutation($id: ID!, $name: String!) { updateActivityType(id: $id, activityType: { name: $name }) { name } }";
    private const string DeleteType = "mutation($id: ID!) { deleteActivityType(id: $id) }";

    [Test]
    public async Task ColourStartsGrayAndIsKeptByARename()
    {
        var client = await CreateUserClientAsync();
        var type = await _domainGraphQl.CreateActivityTypeAsync(client, "Road");
        const string setColor = "mutation($id: ID!, $color: TagColor) { updateActivityType(id: $id, activityType: { name: \"Road\", color: $color }) { color } }";

        var created = _graphQl.Nodes(await _graphQl.DataAsync(client, ColorsQuery), "activityTypes").Single();
        await _graphQl.DataAsync(client, setColor, new { id = type, color = "TEAL" });
        await _graphQl.DataAsync(client, UpdateType, new { id = type, name = "Rollers" });
        var renamed = _graphQl.Nodes(await _graphQl.DataAsync(client, ColorsQuery), "activityTypes").Single();

        await Assert.That(created.GetProperty("color").GetString()).IsEqualTo("GRAY");
        await Assert.That(renamed.GetProperty("color").GetString()).IsEqualTo("TEAL");
    }

    [Test]
    public async Task RenameKeepsTheActivitiesLinked()
    {
        var client = await CreateUserClientAsync();
        var type = await _domainGraphQl.CreateActivityTypeAsync(client, "  Road ");
        var activity = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(typeId: type)));

        await _graphQl.DataAsync(client, UpdateType, new { id = type, name = "Rollers" });

        var node = (await _graphQl.DataAsync(client, ActivityNodeQuery, new { id = activity })).GetProperty("node");
        await Assert.That(_domainGraphQl.TypeName(node)).IsEqualTo("Rollers");
    }

    [Test]
    public async Task DuplicateNameIsRejectedIgnoringCaseButAllowedForAnotherUser()
    {
        var luca = await CreateUserClientAsync("luca@example.com");
        var mia = await CreateUserClientAsync("mia@example.com");
        await _domainGraphQl.CreateActivityTypeAsync(luca, "Road");
        var other = await _domainGraphQl.CreateActivityTypeAsync(luca, "Track");

        var renameToDuplicate = await _graphQl.PostAsync(luca, UpdateType, new { id = other, name = " ROAD " });
        await _domainGraphQl.CreateActivityTypeAsync(mia, "road");

        await Assert.That(_graphQl.ErrorCodes(renameToDuplicate)).Contains(DomainGraphQLException.ValidationCode);
        var extensions = renameToDuplicate.GetProperty("errors")[0].GetProperty("extensions");
        await Assert.That(extensions.GetProperty("field").GetString()).IsEqualTo("name");
        await Assert.That(extensions.GetProperty("rule").GetString()).IsEqualTo(UserLists.NameTakenRule);
    }

    [Test]
    public async Task AnotherUserCannotSeeChangeOrUseAType()
    {
        var luca = await CreateUserClientAsync("luca@example.com");
        var mia = await CreateUserClientAsync("mia@example.com");
        var type = await _domainGraphQl.CreateActivityTypeAsync(luca, "Road");

        var renamed = (await _graphQl.DataAsync(mia, UpdateType, new { id = type, name = "Mine" }))
            .GetProperty("updateActivityType");
        var deleted = (await _graphQl.DataAsync(mia, DeleteType, new { id = type })).GetProperty("deleteActivityType");
        var used = await _graphQl.PostAsync(mia, CreateActivityMutation, new { input = _domainGraphQl.ActivityInput(typeId: type) });

        await Assert.That(_graphQl.IsNull(renamed)).IsTrue();
        await Assert.That(_graphQl.IsNull(deleted)).IsTrue();
        await Assert.That(_graphQl.ErrorCodes(used)).Contains(DomainGraphQLException.ValidationCode);
        await Assert.That(_graphQl.Nodes(await _graphQl.DataAsync(mia, TypesQuery), "activityTypes").Count).IsEqualTo(0);
    }

    [Test]
    public async Task CountsLeaveOutDeletedActivities()
    {
        var client = await CreateUserClientAsync();
        var type = await _domainGraphQl.CreateActivityTypeAsync(client, "Road");
        await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(typeId: type));
        var deleted = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(typeId: type)));
        await _graphQl.DataAsync(client, DeleteActivityMutation, new { id = deleted });

        var listed = _graphQl.Nodes(await _graphQl.DataAsync(client, TypesQuery), "activityTypes").Single();

        await Assert.That(listed.GetProperty("activityCount").GetInt32()).IsEqualTo(1);
    }

    [Test]
    public async Task DeletingTheLastTypeLeavesItsActivitiesWithoutOne()
    {
        var client = await CreateUserClientAsync();
        var type = await _domainGraphQl.CreateActivityTypeAsync(client, "Road");
        var activity = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(typeId: type, distance: 42)));

        await _graphQl.DataAsync(client, DeleteType, new { id = type });

        var node = (await _graphQl.DataAsync(client, ActivityNodeQuery, new { id = activity })).GetProperty("node");
        await Assert.That(_domainGraphQl.TypeName(node)).IsNull();
        await Assert.That(node.GetProperty("distance").GetDouble()).IsEqualTo(42);
        await Assert.That(_graphQl.Nodes(await _graphQl.DataAsync(client, TypesQuery), "activityTypes").Count).IsEqualTo(0);
    }

    [Test]
    public async Task TypesAreListedAlphabeticallyIgnoringCase()
    {
        var client = await CreateUserClientAsync();
        await _domainGraphQl.CreateActivityTypeAsync(client, "Track");
        await _domainGraphQl.CreateActivityTypeAsync(client, "gravel");
        await _domainGraphQl.CreateActivityTypeAsync(client, "Road");

        var names = _graphQl.Nodes(await _graphQl.DataAsync(client, TypesQuery), "activityTypes")
            .Select(t => t.GetProperty("name").GetString()!).ToList();

        await Assert.That(names).IsEquivalentTo(["gravel", "Road", "Track"], CollectionOrdering.Matching);
    }

    [Test]
    public async Task RestoreAddsOnlyWhatIsMissing()
    {
        var client = await CreateUserClientAsync();
        await _domainGraphQl.CreateActivityTypeAsync(client, "gravel");
        await _domainGraphQl.CreateTagAsync(client, "Training");
        const string restore = "mutation { restoreInitialTagsAndTypes }";
        const string tagsQuery = "query { tags { nodes { name } } }";

        await _graphQl.DataAsync(client, restore);
        await _graphQl.DataAsync(client, restore);

        var types = _graphQl.Nodes(await _graphQl.DataAsync(client, TypesQuery), "activityTypes")
            .Select(t => t.GetProperty("name").GetString()!).ToList();
        var tags = _graphQl.Nodes(await _graphQl.DataAsync(client, tagsQuery), "tags")
            .Select(t => t.GetProperty("name").GetString()!).ToList();
        await Assert.That(types).IsEquivalentTo(["gravel", "Indoor", "Mountainbike", "Strasse"], CollectionOrdering.Matching);
        await Assert.That(tags).IsEquivalentTo(
            ["Erholung", "Gruppenausfahrt", "Pendeln", "Rennen", "Training", "Urlaub"], CollectionOrdering.Matching);
    }

    [Test]
    public async Task TagUsageCountsEveryKindOfRecord()
    {
        var client = await CreateUserClientAsync();
        var tag = _domainGraphQl.Id(await _domainGraphQl.CreateTagAsync(client, "race"));
        await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(tagIds: [tag]));
        var deleted = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(tagIds: [tag])));
        await _graphQl.DataAsync(client, DeleteActivityMutation, new { id = deleted });
        await _domainGraphQl.CreateBikeAsync(client, _domainGraphQl.BikeInput(tagIds: [tag]));

        var usage = _graphQl.Nodes(await _graphQl.DataAsync(client,
            "query { tags { nodes { usage { activityCount bicycleCount gadgetCount eventCount } } } }"), "tags")
            .Single().GetProperty("usage");

        await Assert.That(usage.GetProperty("activityCount").GetInt32()).IsEqualTo(1);
        await Assert.That(usage.GetProperty("bicycleCount").GetInt32()).IsEqualTo(1);
        await Assert.That(usage.GetProperty("gadgetCount").GetInt32()).IsEqualTo(0);
        await Assert.That(usage.GetProperty("eventCount").GetInt32()).IsEqualTo(0);
    }
}
