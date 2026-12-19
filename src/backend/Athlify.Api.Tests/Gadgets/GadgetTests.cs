using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.Equipment;
using static Athlify.Api.Tests.Infrastructure.DomainGraphQl;

namespace Athlify.Api.Tests.Gadgets;

[Category("#Unit")]
[Category("Domain")]
public class GadgetTests : WebApiTestBase
{
    private readonly GraphQl _graphQl = new();
    private readonly DomainGraphQl _domainGraphQl = new();

    private const string GadgetsQuery = "query { gadgets { nodes { id model } } }";

    [Test]
    public async Task CreateUpdateAndDeleteWithBicycleLinks()
    {
        var client = await CreateUserClientAsync();
        var road = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client, _domainGraphQl.BikeInput(model: "Ultimate")));
        var gravel = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client, _domainGraphQl.BikeInput(model: "Grail")));
        var tag = _domainGraphQl.Id(await _domainGraphQl.CreateTagAsync(client, "electronics"));

        var created = await _domainGraphQl.CreateGadgetAsync(client, _domainGraphQl.GadgetInput(price: 449m, bikeIds: [road, gravel], tagIds: [tag]));
        var updated = (await _graphQl.DataAsync(client, UpdateGadgetMutation, new
        {
            id = _domainGraphQl.Id(created),
            input = _domainGraphQl.GadgetInput(model: "Edge 1050", bikeIds: [gravel]),
        })).GetProperty("updateGadget");
        var bike = (await _graphQl.DataAsync(client, "query($id: ID!) { node(id: $id) { ... on Bike { gadgets { id } } } }", new { id = gravel }))
            .GetProperty("node");

        await Assert.That(created.GetProperty("price").GetDecimal()).IsEqualTo(449m);
        await Assert.That(_domainGraphQl.Ids(created.GetProperty("bikes").EnumerateArray())).IsEquivalentTo([road, gravel]);
        await Assert.That(_domainGraphQl.TagNames(created)).IsEquivalentTo(["electronics"]);
        await Assert.That(updated.GetProperty("model").GetString()).IsEqualTo("Edge 1050");
        await Assert.That(_domainGraphQl.Ids(updated.GetProperty("bikes").EnumerateArray())).IsEquivalentTo([gravel]);
        await Assert.That(_domainGraphQl.TagNames(updated)).IsEmpty();
        await Assert.That(_domainGraphQl.Ids(bike.GetProperty("gadgets").EnumerateArray())).IsEquivalentTo([_domainGraphQl.Id(created)]);

        var deleted = (await _graphQl.DataAsync(client, DeleteGadgetMutation, new { id = _domainGraphQl.Id(created) })).GetProperty("deleteGadget");
        await Assert.That(deleted.GetString()).IsEqualTo(_domainGraphQl.Id(created));
        await Assert.That(_graphQl.Nodes(await _graphQl.DataAsync(client, GadgetsQuery), "gadgets").Count).IsEqualTo(0);
    }

    [Test]
    public async Task InvalidValuesNameTheFieldAndRule()
    {
        var client = await CreateUserClientAsync();
        var cases = new (object Input, string Field, string? Rule, int? MaxLength)[]
        {
            (_domainGraphQl.GadgetInput(brand: " "), "brand", null, null),
            (_domainGraphQl.GadgetInput(nickname: new string('a', Athlify.Model.Common.Equipment.MaxNameLength + 1)),
                "nickname", ValidationErrors.TooLongRule, Athlify.Model.Common.Equipment.MaxNameLength),
            (_domainGraphQl.GadgetInput(price: -5m), "price", EquipmentValidation.PriceNegativeRule, null),
            (_domainGraphQl.GadgetInput(price: EquipmentValidation.MaxPrice + 0.01m), "price", EquipmentValidation.PriceTooLargeRule, null),
            (_domainGraphQl.GadgetInput(purchaseDate: "2025-05-01", deactivationDate: "2025-04-30"),
                "deactivationDate", EquipmentValidation.DeactivationBeforePurchaseRule, null),
        };

        foreach (var (input, field, rule, maxLength) in cases)
        {
            var root = await _graphQl.PostAsync(client, CreateGadgetMutation, new { input });
            await _graphQl.AssertValidationRuleAsync(root, field, rule, maxLength);
        }

        await Assert.That(_graphQl.Nodes(await _graphQl.DataAsync(client, GadgetsQuery), "gadgets").Count).IsEqualTo(0);
    }

    [Test]
    public async Task ActivitiesUseGadgetsAndDeletingAGadgetUnlinksThem()
    {
        var client = await CreateUserClientAsync();
        var gadget = _domainGraphQl.Id(await _domainGraphQl.CreateGadgetAsync(client));
        var active = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(gadgetIds: [gadget])));
        var softDeleted = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(gadgetIds: [gadget])));
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        await _graphQl.DataAsync(client, UpdateGadgetMutation, new { id = gadget, input = _domainGraphQl.GadgetInput(bikeIds: [bike]) });
        await _graphQl.DataAsync(client, DeleteActivityMutation, new { id = softDeleted });

        var before = (await _graphQl.DataAsync(client, ActivityNodeQuery, new { id = active })).GetProperty("node");
        await _graphQl.DataAsync(client, DeleteGadgetMutation, new { id = gadget });
        var after = (await _graphQl.DataAsync(client, ActivityNodeQuery, new { id = active })).GetProperty("node");
        var bikeAfter = (await _graphQl.DataAsync(client, "query($id: ID!) { node(id: $id) { ... on Bike { gadgets { id } } } }", new { id = bike }))
            .GetProperty("node");

        await Assert.That(_domainGraphQl.Ids(before.GetProperty("gadgets").EnumerateArray())).IsEquivalentTo([gadget]);
        await Assert.That(after.GetProperty("gadgets").GetArrayLength()).IsEqualTo(0);
        await Assert.That(bikeAfter.GetProperty("gadgets").GetArrayLength()).IsEqualTo(0);
    }

    [Test]
    public async Task ABicycleMountsAndUnmountsItsGadgets()
    {
        var client = await CreateUserClientAsync();
        var gadget = _domainGraphQl.Id(await _domainGraphQl.CreateGadgetAsync(client));
        var query = "query($id: ID!) { node(id: $id) { ... on Gadget { bikes { id } } } }";

        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client, _domainGraphQl.BikeInput(gadgetIds: [gadget])));
        var mounted = (await _graphQl.DataAsync(client, query, new { id = gadget })).GetProperty("node");
        await _graphQl.DataAsync(client, UpdateBikeMutation, new { id = bike, input = _domainGraphQl.BikeInput() });
        var unmounted = (await _graphQl.DataAsync(client, query, new { id = gadget })).GetProperty("node");

        await Assert.That(_domainGraphQl.Ids(mounted.GetProperty("bikes").EnumerateArray())).IsEquivalentTo([bike]);
        await Assert.That(unmounted.GetProperty("bikes").GetArrayLength()).IsEqualTo(0);
    }

    [Test]
    public async Task ForeignGadgetOrBicycleCannotBeLinked()
    {
        var luca = await CreateUserClientAsync();
        var mia = await CreateUserClientAsync("mia@example.com");
        var lucasGadget = _domainGraphQl.Id(await _domainGraphQl.CreateGadgetAsync(luca));
        var lucasBike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(luca));

        var activity = await _graphQl.PostAsync(mia, CreateActivityMutation, new { input = _domainGraphQl.ActivityInput(gadgetIds: [lucasGadget]) });
        var gadget = await _graphQl.PostAsync(mia, CreateGadgetMutation, new { input = _domainGraphQl.GadgetInput(bikeIds: [lucasBike]) });
        var mount = await _graphQl.PostAsync(mia, CreateBikeMutation, new { input = _domainGraphQl.BikeInput(gadgetIds: [lucasGadget]) });
        var node = (await _graphQl.DataAsync(mia, "query($id: ID!) { node(id: $id) { id } }", new { id = lucasGadget })).GetProperty("node");

        await Assert.That(_graphQl.ErrorCodes(activity)).Contains(DomainGraphQLException.ValidationCode);
        await Assert.That(_graphQl.ErrorCodes(gadget)).Contains(DomainGraphQLException.ValidationCode);
        await Assert.That(_graphQl.ErrorCodes(mount)).Contains(DomainGraphQLException.ValidationCode);
        await Assert.That(_graphQl.IsNull(node)).IsTrue();
    }
}
