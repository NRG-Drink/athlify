using Athlify.Model.Users;
using static Athlify.Api.Tests.Infrastructure.BodyStatsGraphQl;

namespace Athlify.Api.Tests.Users;

[Category("#Unit")]
[Category("Auth")]
public class UserQueryTests : WebApiTestBase
{
    private readonly GraphQl _graphQl = new();
    private readonly BodyStatsGraphQl _bodyStatsGraphQl = new();

    [Test]
    public async Task MeReturnsTheSignedInUser()
    {
        var client = await CreateUserClientAsync("admin@example.com", UserRole.Admin);

        var me = (await _graphQl.DataAsync(client, "query { me { id username role language } }")).GetProperty("me");

        await Assert.That(me.GetProperty("username").GetString()).IsEqualTo("admin@example.com");
        await Assert.That(me.GetProperty("role").GetString()).IsEqualTo("ADMIN");
        await Assert.That(me.GetProperty("language").GetString()).IsEqualTo("DE");
    }

    [Test]
    public async Task MeReturnsUserRoleForARegularUser()
    {
        var client = await CreateUserClientAsync("luca@example.com", UserRole.User);

        var me = (await _graphQl.DataAsync(client, "query { me { role } }")).GetProperty("me");

        await Assert.That(me.GetProperty("role").GetString()).IsEqualTo("USER");
    }

    [Test]
    public async Task PasswordHashIsNotPartOfTheSchema()
    {
        var client = await CreateUserClientAsync();

        var root = await _graphQl.PostAsync(client, "query { me { passwordHash } }");

        await Assert.That(root.TryGetProperty("errors", out _)).IsTrue();
    }

    [Test]
    public async Task OwnerIdIsNotPartOfTheSchema()
    {
        var client = await CreateUserClientAsync();

        var root = await _graphQl.PostAsync(client, "query { bodyStats { nodes { userId } } }");

        await Assert.That(root.TryGetProperty("errors", out _)).IsTrue();
    }

    [Test]
    public async Task NodeResolvesOnlyTheSignedInUser()
    {
        var luca = await CreateUserClientAsync("luca@example.com");
        var mia = await CreateUserClientAsync("mia@example.com");
        var lucasId = (await _graphQl.DataAsync(luca, "query { me { id } }")).GetProperty("me").GetProperty("id").GetString();

        const string node = "query($id: ID!) { node(id: $id) { ... on User { username role } } }";
        var own = (await _graphQl.DataAsync(luca, node, new { id = lucasId })).GetProperty("node");
        var foreign = (await _graphQl.DataAsync(mia, node, new { id = lucasId })).GetProperty("node");

        await Assert.That(own.GetProperty("username").GetString()).IsEqualTo("luca@example.com");
        await Assert.That(own.GetProperty("role").GetString()).IsEqualTo("USER");
        await Assert.That(_graphQl.IsNull(foreign)).IsTrue();
    }

    [Test]
    public async Task TwoRootFieldsInOneRequestShareTheDbContext()
    {
        var client = await CreateUserClientAsync();
        await _bodyStatsGraphQl.AddAsync(client, _bodyStatsGraphQl.Input());

        var data = await _graphQl.DataAsync(client, "query { me { username } bodyStats { nodes { id } } }");

        await Assert.That(data.GetProperty("me").GetProperty("username").GetString()).IsEqualTo("luca@example.com");
        await Assert.That(_graphQl.Nodes(data, "bodyStats").Count).IsEqualTo(1);
    }

    [Test]
    public async Task ServerSetsTimestampsAndKeepsCreatedAtOnUpdate()
    {
        var client = await CreateUserClientAsync();
        var added = await _bodyStatsGraphQl.AddAsync(client, _bodyStatsGraphQl.Input(weight: 70));
        var id = added.GetProperty("id").GetString()!;

        var updated = (await _graphQl.DataAsync(client, UpdateMutation, new { id, input = _bodyStatsGraphQl.Input(weight: 71) }))
            .GetProperty("updateBodyStats");

        await Assert.That(updated.GetProperty("createdAt").GetDateTime()).IsEqualTo(added.GetProperty("createdAt").GetDateTime());
        await Assert.That(updated.GetProperty("modifiedAt").GetDateTime()).IsGreaterThan(added.GetProperty("modifiedAt").GetDateTime());
    }
}
