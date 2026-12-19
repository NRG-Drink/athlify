using Athlify.Api.Domain.Common;
using Athlify.Model.Common;
using static Athlify.Api.Tests.DomainGraphQl;
using static Athlify.Api.Tests.GraphQl;

namespace Athlify.Api.Tests;

public class GadgetTests : WebApiTestBase
{
    private const string GadgetsQuery = "query { gadgets { nodes { id model } } }";

    [Test]
    public async Task CreateUpdateAndDeleteWithBicycleLinks()
    {
        var client = await CreateUserClientAsync();
        var road = Id(await CreateBikeAsync(client, BikeInput(model: "Ultimate")));
        var gravel = Id(await CreateBikeAsync(client, BikeInput(model: "Grail")));
        var tag = Id(await CreateTagAsync(client, "electronics"));

        var created = await CreateGadgetAsync(client, GadgetInput(price: 449m, bikeIds: [road, gravel], tagIds: [tag]));
        var updated = (await DataAsync(client, UpdateGadgetMutation, new
        {
            id = Id(created),
            input = GadgetInput(model: "Edge 1050", bikeIds: [gravel]),
        })).GetProperty("updateGadget");
        var bike = (await DataAsync(client, "query($id: ID!) { node(id: $id) { ... on Bike { gadgets { id } } } }", new { id = gravel }))
            .GetProperty("node");

        await Assert.That(created.GetProperty("price").GetDecimal()).IsEqualTo(449m);
        await Assert.That(Ids(created.GetProperty("bikes").EnumerateArray())).IsEquivalentTo([road, gravel]);
        await Assert.That(TagNames(created)).IsEquivalentTo(["electronics"]);
        await Assert.That(updated.GetProperty("model").GetString()).IsEqualTo("Edge 1050");
        await Assert.That(Ids(updated.GetProperty("bikes").EnumerateArray())).IsEquivalentTo([gravel]);
        await Assert.That(TagNames(updated)).IsEmpty();
        await Assert.That(Ids(bike.GetProperty("gadgets").EnumerateArray())).IsEquivalentTo([Id(created)]);

        var deleted = (await DataAsync(client, DeleteGadgetMutation, new { id = Id(created) })).GetProperty("deleteGadget");
        await Assert.That(deleted.GetString()).IsEqualTo(Id(created));
        await Assert.That(Nodes(await DataAsync(client, GadgetsQuery), "gadgets").Count).IsEqualTo(0);
    }

    [Test]
    public async Task InvalidValuesNameTheFieldAndRule()
    {
        var client = await CreateUserClientAsync();
        var cases = new (object Input, string Field, string? Rule, int? MaxLength)[]
        {
            (GadgetInput(brand: " "), "brand", null, null),
            (GadgetInput(nickname: new string('a', Equipment.MaxNameLength + 1)),
                "nickname", ValidationErrors.TooLongRule, Equipment.MaxNameLength),
            (GadgetInput(price: -5m), "price", EquipmentValidation.PriceNegativeRule, null),
            (GadgetInput(price: EquipmentValidation.MaxPrice + 0.01m), "price", EquipmentValidation.PriceTooLargeRule, null),
            (GadgetInput(purchaseDate: "2025-05-01", deactivationDate: "2025-04-30"),
                "deactivationDate", EquipmentValidation.DeactivationBeforePurchaseRule, null),
        };

        foreach (var (input, field, rule, maxLength) in cases)
        {
            var root = await PostAsync(client, CreateGadgetMutation, new { input });
            await AssertValidationRuleAsync(root, field, rule, maxLength);
        }

        await Assert.That(Nodes(await DataAsync(client, GadgetsQuery), "gadgets").Count).IsEqualTo(0);
    }

    [Test]
    public async Task ActivitiesUseGadgetsAndDeletingAGadgetUnlinksThem()
    {
        var client = await CreateUserClientAsync();
        var gadget = Id(await CreateGadgetAsync(client));
        var active = Id(await CreateActivityAsync(client, ActivityInput(gadgetIds: [gadget])));
        var softDeleted = Id(await CreateActivityAsync(client, ActivityInput(gadgetIds: [gadget])));
        var bike = Id(await CreateBikeAsync(client));
        await DataAsync(client, UpdateGadgetMutation, new { id = gadget, input = GadgetInput(bikeIds: [bike]) });
        await DataAsync(client, DeleteActivityMutation, new { id = softDeleted });

        var before = (await DataAsync(client, ActivityNodeQuery, new { id = active })).GetProperty("node");
        await DataAsync(client, DeleteGadgetMutation, new { id = gadget });
        var after = (await DataAsync(client, ActivityNodeQuery, new { id = active })).GetProperty("node");
        var bikeAfter = (await DataAsync(client, "query($id: ID!) { node(id: $id) { ... on Bike { gadgets { id } } } }", new { id = bike }))
            .GetProperty("node");

        await Assert.That(Ids(before.GetProperty("gadgets").EnumerateArray())).IsEquivalentTo([gadget]);
        await Assert.That(after.GetProperty("gadgets").GetArrayLength()).IsEqualTo(0);
        await Assert.That(bikeAfter.GetProperty("gadgets").GetArrayLength()).IsEqualTo(0);
    }

    [Test]
    public async Task ABicycleMountsAndUnmountsItsGadgets()
    {
        var client = await CreateUserClientAsync();
        var gadget = Id(await CreateGadgetAsync(client));
        var query = "query($id: ID!) { node(id: $id) { ... on Gadget { bikes { id } } } }";

        var bike = Id(await CreateBikeAsync(client, BikeInput(gadgetIds: [gadget])));
        var mounted = (await DataAsync(client, query, new { id = gadget })).GetProperty("node");
        await DataAsync(client, UpdateBikeMutation, new { id = bike, input = BikeInput() });
        var unmounted = (await DataAsync(client, query, new { id = gadget })).GetProperty("node");

        await Assert.That(Ids(mounted.GetProperty("bikes").EnumerateArray())).IsEquivalentTo([bike]);
        await Assert.That(unmounted.GetProperty("bikes").GetArrayLength()).IsEqualTo(0);
    }

    [Test]
    public async Task ForeignGadgetOrBicycleCannotBeLinked()
    {
        var luca = await CreateUserClientAsync();
        var mia = await CreateUserClientAsync("mia@example.com");
        var lucasGadget = Id(await CreateGadgetAsync(luca));
        var lucasBike = Id(await CreateBikeAsync(luca));

        var activity = await PostAsync(mia, CreateActivityMutation, new { input = ActivityInput(gadgetIds: [lucasGadget]) });
        var gadget = await PostAsync(mia, CreateGadgetMutation, new { input = GadgetInput(bikeIds: [lucasBike]) });
        var mount = await PostAsync(mia, CreateBikeMutation, new { input = BikeInput(gadgetIds: [lucasGadget]) });
        var node = (await DataAsync(mia, "query($id: ID!) { node(id: $id) { id } }", new { id = lucasGadget })).GetProperty("node");

        await Assert.That(ErrorCodes(activity)).Contains(DomainErrors.ValidationCode);
        await Assert.That(ErrorCodes(gadget)).Contains(DomainErrors.ValidationCode);
        await Assert.That(ErrorCodes(mount)).Contains(DomainErrors.ValidationCode);
        await Assert.That(IsNull(node)).IsTrue();
    }
}
