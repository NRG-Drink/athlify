using Athlify.Model.Bikes;
using Athlify.Model.Common;
using Athlify.Model.Gadgets;
using Athlify.Model.SavedViews;
using Athlify.Model.Users;

namespace Athlify.Api.Tests;

/// <summary>The API contract: domain types are exposed, server-owned and secret fields are not.</summary>
public class SchemaTests : WebApiTestBase
{
    // TODO: Re-enable these tests once the schema is stable and we can rely on it not changing frequently.
    //[Test]
    //public async Task SchemaExposesTheDomainButNoOwnerOrSecretFields()
    //{
    //    var sdl = await Factory.CreateClient().GetStringAsync("/graphql?sdl");

    //    foreach (var type in new[] { "User", "BodyStats", "Tag", "Bike", "Gadget", "MaintenanceCycle", "Activity", "Event" })
    //    {
    //        await Assert.That(sdl).Contains($"type {type} implements Node");
    //    }

    //    foreach (var enumType in new[] { "ActivityType", "EventType", "Source", "Language" })
    //    {
    //        await Assert.That(sdl).Contains($"enum {enumType} ");
    //    }

    //    // Fields (and filter or sort fields) are written as "  name:" at the start of a line; arguments are not.
    //    foreach (var hidden in new[] { "userId", "passwordHash", "normalizedName", "deletedAt", "mergeId", "accessToken" })
    //    {
    //        await Assert.That(sdl).DoesNotContain($"\n  {hidden}:");
    //    }

    //    await Assert.That(sdl).DoesNotContain("WahooConnection");
    //    await Assert.That(InputType(sdl, "ActivityInput")).DoesNotContain("averageSpeed");
    //    await Assert.That(InputType(sdl, "ActivityInput")).DoesNotContain("source");
    //}

    [Test]
    public async Task InputsAreNamedInputWithoutDtoOrDoubledSuffix()
    {
        var sdl = await FetchSdl();

        foreach (var input in new[]
                 {
                     "ActivityInput", "BodyStatsInput", "EventInput", "GadgetInput",
                     "MaintenanceCycleInput", "SavedViewInput", "SavedViewUpdateInput", "TagInput", "BikeInput",
                 })
        {
            await Assert.That(sdl).Contains($"input {input} {{");
        }

        await Assert.That(sdl).DoesNotContain("Dto");
        await Assert.That(sdl).DoesNotContain("InputInput");
    }

    [Test]
    public async Task UserExposesUidAndRoleEnumButNoEmail()
    {
        var sdl = await FetchSdl();

        var user = Block(sdl, "type User implements Node {");

        await Assert.That(user).Contains("\n  uid: UUID!");
        await Assert.That(user).Contains("\n  role: UserRole!");
        await Assert.That(user).DoesNotContain("\n  email:");
        await Assert.That(user).DoesNotContain("\n  role: String");
        await Assert.That(sdl).Contains("enum UserRole {\n  USER\n  ADMIN\n}");
    }

    [Test]
    public async Task GarageExposesCalculatedFieldsAndStatusEnum()
    {
        var sdl = await FetchSdl();

        await Assert.That(sdl).Contains("enum MaintenanceStatus {\n  OK\n  DUE_SOON\n  DUE\n  UNKNOWN\n  INACTIVE\n}");
        await Assert.That(Block(sdl, "type Bike implements Node & Equipment {")).Contains("\n  totalDistance: Float!");
        await Assert.That(Block(sdl, "type Gadget implements Node & Equipment {")).Contains("\n  totalDistance: Float!");
        await Assert.That(Block(sdl, "interface Equipment {")).Contains("\n  totalDistance: Float!");
        var cycle = Block(sdl, "type MaintenanceCycle implements Node {");
        await Assert.That(cycle).Contains("\n  distanceSinceService: Float!");
        await Assert.That(cycle).Contains("\n  daysSinceService: Int ");
        await Assert.That(cycle).Contains("\n  status: MaintenanceStatus!");
    }

    [Test]
    public async Task SavedViewExposesTheScopeEnumAndAnOpaqueJsonPayload()
    {
        var sdl = await FetchSdl();

        var savedView = Block(sdl, "type SavedView implements Node {");

        await Assert.That(savedView).Contains("\n  scope: SavedViewScope!");
        await Assert.That(savedView).Contains("\n  data: Any!");
        await Assert.That(savedView).DoesNotContain("\n  userId:");
        await Assert.That(sdl).Contains("enum SavedViewScope {\n  ACTIVITIES\n  EVENTS\n  BODY_STATS\n  DASHBOARD\n}");
        await Assert.That(sdl).Contains("savedViews(scope: SavedViewScope!): [SavedView!]!");
        await Assert.That(sdl).Contains("updateSavedView(id: ID!, savedView: SavedViewUpdateInput!): SavedView");
        await Assert.That(sdl).Contains("reorderSavedViews(scope: SavedViewScope!, ids: [ID!]!): [SavedView!]!");
        await Assert.That(savedView).DoesNotContain("\n  position:");
    }

    [Test]
    public async Task RefreshTokensAreNotPartOfTheSchema()
    {
        var sdl = await FetchSdl();

        await Assert.That(sdl).DoesNotContain("type RefreshToken");
        await Assert.That(sdl).DoesNotContain("tokenHash");
    }

    private async Task<string> FetchSdl() =>
        (await Factory.CreateClient().GetStringAsync("/graphql?sdl")).Replace("\r\n", "\n");

    private static string Block(string sdl, string header)
    {
        var start = sdl.IndexOf(header, StringComparison.Ordinal);
        return sdl[start..sdl.IndexOf("\n}", start, StringComparison.Ordinal)];
    }

    private static string InputType(string sdl, string name) => Block(sdl, $"input {name} {{");
}
