using Athlify.Api.Domain.Common;
using TUnit.Assertions.Enums;
using static Athlify.Api.Tests.DomainGraphQl;
using static Athlify.Api.Tests.GraphQl;

namespace Athlify.Api.Tests;

public class ActivityTypeTests : WebApiTestBase
{
    private const string TypesQuery = "query { activityTypes { nodes { id name activityCount } } }";
    private const string UpdateType = "mutation($id: ID!, $name: String!) { updateActivityType(id: $id, activityType: { name: $name }) { name } }";
    private const string DeleteType = "mutation($id: ID!) { deleteActivityType(id: $id) }";

    [Test]
    public async Task RenameKeepsTheActivitiesLinked()
    {
        var client = await CreateUserClientAsync();
        var type = await CreateActivityTypeAsync(client, "  Road ");
        var activity = Id(await CreateActivityAsync(client, ActivityInput(typeId: type)));

        await DataAsync(client, UpdateType, new { id = type, name = "Rollers" });

        var node = (await DataAsync(client, ActivityNodeQuery, new { id = activity })).GetProperty("node");
        await Assert.That(TypeName(node)).IsEqualTo("Rollers");
    }

    [Test]
    public async Task DuplicateNameIsRejectedIgnoringCaseButAllowedForAnotherUser()
    {
        var luca = await CreateUserClientAsync("luca@example.com");
        var mia = await CreateUserClientAsync("mia@example.com");
        await CreateActivityTypeAsync(luca, "Road");
        var other = await CreateActivityTypeAsync(luca, "Track");

        var renameToDuplicate = await PostAsync(luca, UpdateType, new { id = other, name = " ROAD " });
        await CreateActivityTypeAsync(mia, "road");

        await Assert.That(ErrorCodes(renameToDuplicate)).Contains(DomainErrors.ValidationCode);
        var extensions = renameToDuplicate.GetProperty("errors")[0].GetProperty("extensions");
        await Assert.That(extensions.GetProperty("field").GetString()).IsEqualTo("name");
        await Assert.That(extensions.GetProperty("rule").GetString()).IsEqualTo(UserLists.NameTakenRule);
    }

    [Test]
    public async Task AnotherUserCannotSeeChangeOrUseAType()
    {
        var luca = await CreateUserClientAsync("luca@example.com");
        var mia = await CreateUserClientAsync("mia@example.com");
        var type = await CreateActivityTypeAsync(luca, "Road");

        var renamed = (await DataAsync(mia, UpdateType, new { id = type, name = "Mine" }))
            .GetProperty("updateActivityType");
        var deleted = (await DataAsync(mia, DeleteType, new { id = type })).GetProperty("deleteActivityType");
        var used = await PostAsync(mia, CreateActivityMutation, new { input = ActivityInput(typeId: type) });

        await Assert.That(IsNull(renamed)).IsTrue();
        await Assert.That(IsNull(deleted)).IsTrue();
        await Assert.That(ErrorCodes(used)).Contains(DomainErrors.ValidationCode);
        await Assert.That(Nodes(await DataAsync(mia, TypesQuery), "activityTypes").Count).IsEqualTo(0);
    }

    [Test]
    public async Task CountsLeaveOutDeletedActivities()
    {
        var client = await CreateUserClientAsync();
        var type = await CreateActivityTypeAsync(client, "Road");
        await CreateActivityAsync(client, ActivityInput(typeId: type));
        var deleted = Id(await CreateActivityAsync(client, ActivityInput(typeId: type)));
        await DataAsync(client, DeleteActivityMutation, new { id = deleted });

        var listed = Nodes(await DataAsync(client, TypesQuery), "activityTypes").Single();

        await Assert.That(listed.GetProperty("activityCount").GetInt32()).IsEqualTo(1);
    }

    [Test]
    public async Task DeletingTheLastTypeLeavesItsActivitiesWithoutOne()
    {
        var client = await CreateUserClientAsync();
        var type = await CreateActivityTypeAsync(client, "Road");
        var activity = Id(await CreateActivityAsync(client, ActivityInput(typeId: type, distance: 42)));

        await DataAsync(client, DeleteType, new { id = type });

        var node = (await DataAsync(client, ActivityNodeQuery, new { id = activity })).GetProperty("node");
        await Assert.That(TypeName(node)).IsNull();
        await Assert.That(node.GetProperty("distance").GetDouble()).IsEqualTo(42);
        await Assert.That(Nodes(await DataAsync(client, TypesQuery), "activityTypes").Count).IsEqualTo(0);
    }

    [Test]
    public async Task TypesAreListedAlphabeticallyIgnoringCase()
    {
        var client = await CreateUserClientAsync();
        await CreateActivityTypeAsync(client, "Track");
        await CreateActivityTypeAsync(client, "gravel");
        await CreateActivityTypeAsync(client, "Road");

        var names = Nodes(await DataAsync(client, TypesQuery), "activityTypes")
            .Select(t => t.GetProperty("name").GetString()!).ToList();

        await Assert.That(names).IsEquivalentTo(new[] { "gravel", "Road", "Track" }, CollectionOrdering.Matching);
    }

    [Test]
    public async Task RestoreAddsOnlyWhatIsMissing()
    {
        var client = await CreateUserClientAsync();
        await CreateActivityTypeAsync(client, "gravel");
        await CreateTagAsync(client, "Training");
        const string restore = "mutation { restoreInitialTagsAndTypes }";
        const string tagsQuery = "query { tags { nodes { name } } }";

        await DataAsync(client, restore);
        await DataAsync(client, restore);

        var types = Nodes(await DataAsync(client, TypesQuery), "activityTypes")
            .Select(t => t.GetProperty("name").GetString()!).ToList();
        var tags = Nodes(await DataAsync(client, tagsQuery), "tags")
            .Select(t => t.GetProperty("name").GetString()!).ToList();
        await Assert.That(types).IsEquivalentTo(new[] { "gravel", "Indoor", "Mountainbike", "Strasse" }, CollectionOrdering.Matching);
        await Assert.That(tags).IsEquivalentTo(
            new[] { "Erholung", "Gruppenausfahrt", "Pendeln", "Rennen", "Training", "Urlaub" }, CollectionOrdering.Matching);
    }

    [Test]
    public async Task TagUsageCountsEveryKindOfRecord()
    {
        var client = await CreateUserClientAsync();
        var tag = Id(await CreateTagAsync(client, "race"));
        await CreateActivityAsync(client, ActivityInput(tagIds: [tag]));
        var deleted = Id(await CreateActivityAsync(client, ActivityInput(tagIds: [tag])));
        await DataAsync(client, DeleteActivityMutation, new { id = deleted });
        await CreateBikeAsync(client, BikeInput(tagIds: [tag]));

        var usage = Nodes(await DataAsync(client,
            "query { tags { nodes { usage { activityCount bicycleCount gadgetCount eventCount } } } }"), "tags")
            .Single().GetProperty("usage");

        await Assert.That(usage.GetProperty("activityCount").GetInt32()).IsEqualTo(1);
        await Assert.That(usage.GetProperty("bicycleCount").GetInt32()).IsEqualTo(1);
        await Assert.That(usage.GetProperty("gadgetCount").GetInt32()).IsEqualTo(0);
        await Assert.That(usage.GetProperty("eventCount").GetInt32()).IsEqualTo(0);
    }
}
