namespace Athlify.Api.Tests.Hosting;

/// <summary>The API contract: domain types are exposed, server-owned and secret fields are not.</summary>
[Category("#Unit")]
[Category("Platform")]
public class SchemaTests : WebApiTestBase
{
    /// <summary>Fields that hold an owner, a secret or server-only state and must never be part of the schema.</summary>
    private static readonly string[] HiddenFields =
    [
        "userId", "passwordHash", "normalizedName", "deletedAt", "mergeId",
        "accessToken", "refreshToken", "tokenHash", "tokenExpiresAt", "clientSecret", "wahooUserId",
    ];

    /// <summary>Entities that only the server reads.</summary>
    private static readonly string[] HiddenTypes = ["RefreshToken", "WahooConnection", "WahooCredentials", "WahooSkippedWorkout"];

    [Test]
    public async Task DomainTypesAreNodes()
    {
        var sdl = await FetchSdl();

        foreach (var type in new[] { "User", "BodyStats", "Tag", "Bike", "Gadget", "MaintenanceCycle", "Activity", "ActivityType", "Event", "EventType", "SavedView" })
        {
            await Assert.That(sdl).Contains($"type {type} implements Node");
        }
    }

    [Test]
    public async Task NoTypeOrInputExposesAnOwnerOrSecretField()
    {
        var sdl = await FetchSdl();

        foreach (var field in HiddenFields)
        {
            await Assert.That(sdl).DoesNotContain($"\n  {field}:");
            await Assert.That(sdl).DoesNotContain($"\n  {field}(");
        }

        foreach (var type in HiddenTypes)
        {
            await Assert.That(sdl).DoesNotContain($"type {type} ");
            await Assert.That(sdl).DoesNotContain($"input {type}");
        }
    }

    [Test]
    public async Task ActivityInputLeavesCalculatedAndImportedValuesToTheServer()
    {
        var activityInput = InputType(await FetchSdl(), "ActivityInput");

        await Assert.That(activityInput).DoesNotContain("\n  averageSpeed:");
        await Assert.That(activityInput).DoesNotContain("\n  source:");
    }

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

    private async Task<string> FetchSdl()
        => (await Factory.CreateClient().GetStringAsync("/graphql?sdl")).Replace("\r\n", "\n");

    private static string Block(string sdl, string header)
    {
        var start = sdl.IndexOf(header, StringComparison.Ordinal);
        return sdl[start..sdl.IndexOf("\n}", start, StringComparison.Ordinal)];
    }

    private static string InputType(string sdl, string name) => Block(sdl, $"input {name} {{");
}
