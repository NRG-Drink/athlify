using Athlify.Api.Domain.Common;
using static Athlify.Api.Tests.Infrastructure.BodyStatsGraphQl;

namespace Athlify.Api.Tests;

/// <summary>Users see and change only their own records.</summary>
[Category("#Unit")]
[Category("Auth")]
public class OwnershipTests : WebApiTestBase
{
    private readonly GraphQl _graphQl = new();
    private readonly BodyStatsGraphQl _bodyStatsGraphQl = new();

    [Test]
    public async Task BodyStatsListShowsOnlyOwnEntries()
    {
        var luca = await CreateUserClientAsync("luca@example.com");
        var mia = await CreateUserClientAsync("mia@example.com");
        await _bodyStatsGraphQl.AddAsync(luca, _bodyStatsGraphQl.Input(weight: 70));

        var lucasList = _graphQl.Nodes(await _graphQl.DataAsync(luca, ListQuery), "bodyStats");
        var miasList = _graphQl.Nodes(await _graphQl.DataAsync(mia, ListQuery), "bodyStats");

        await Assert.That(lucasList.Count).IsEqualTo(1);
        await Assert.That(miasList.Count).IsEqualTo(0);
    }

    [Test]
    public async Task ForeignBodyStatsIdBehavesAsMissing()
    {
        var luca = await CreateUserClientAsync("luca@example.com");
        var mia = await CreateUserClientAsync("mia@example.com");
        var id = (await _bodyStatsGraphQl.AddAsync(luca, _bodyStatsGraphQl.Input(weight: 70))).GetProperty("id").GetString()!;

        var node = (await _graphQl.DataAsync(mia, NodeQuery, new { id })).GetProperty("node");
        var updated = (await _graphQl.DataAsync(mia, UpdateMutation, new { id, input = _bodyStatsGraphQl.Input(weight: 99) })).GetProperty("updateBodyStats");
        var deleted = (await _graphQl.DataAsync(mia, DeleteMutation, new { id })).GetProperty("deleteBodyStats");
        var stillThere = (await _graphQl.DataAsync(luca, NodeQuery, new { id })).GetProperty("node");

        await Assert.That(_graphQl.IsNull(node)).IsTrue();
        await Assert.That(_graphQl.IsNull(updated)).IsTrue();
        await Assert.That(_graphQl.IsNull(deleted)).IsTrue();
        await Assert.That(stillThere.GetProperty("weight").GetDouble()).IsEqualTo(70.0);
    }

    [Test]
    public async Task RequestWithoutUserIsRejected()
    {
        var anonymous = Factory.CreateClient();

        var list = await _graphQl.PostAsync(anonymous, ListQuery);
        var add = await _graphQl.PostAsync(anonymous, AddMutation, new { input = _bodyStatsGraphQl.Input() });

        await Assert.That(_graphQl.ErrorCodes(list)).Contains(DomainGraphQLException.NotAuthenticatedCode);
        await Assert.That(_graphQl.ErrorCodes(add)).Contains(DomainGraphQLException.NotAuthenticatedCode);
    }
}
