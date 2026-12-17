using Athlify.Api.Domain.Common;
using System.Globalization;
using Athlify.Model.Bikes;
using Athlify.Model.Common;
using static Athlify.Api.Tests.DomainGraphQl;
using static Athlify.Api.Tests.GraphQl;

namespace Athlify.Api.Tests;

public class BikeTests : WebApiTestBase
{
    private const string BikesQuery = "query { bikes { nodes { id brand model } } }";
    private const string BikePriceQuery = "query($id: ID!) { node(id: $id) { ... on Bike { price } } }";

    [Test]
    public async Task CreateUpdateAndDeleteRoundTrip()
    {
        var client = await CreateUserClientAsync();
        var race = Id(await CreateTagAsync(client, "race"));

        var created = await CreateBikeAsync(client, BikeInput(
            brand: "Canyon", model: "Grail", purchaseDate: "2024-03-01", price: 2499.90m, tagIds: [race]));
        var updated = (await DataAsync(client, UpdateBikeMutation, new
        {
            id = Id(created),
            input = BikeInput(brand: "Canyon", model: "Grail CF", purchaseDate: "2024-03-01", deactivationDate: "2026-01-31"),
        })).GetProperty("updateBike");
        var deleted = (await DataAsync(client, DeleteBikeMutation, new { id = Id(created) })).GetProperty("deleteBike");

        await Assert.That(created.GetProperty("purchaseDate").GetString()).IsEqualTo("2024-03-01");
        await Assert.That(created.GetProperty("price").GetDecimal()).IsEqualTo(2499.90m);
        await Assert.That(created.GetProperty("source").GetString()).IsEqualTo("MANUAL");
        await Assert.That(TagNames(created)).IsEquivalentTo(new[] { "race" });
        await Assert.That(updated.GetProperty("model").GetString()).IsEqualTo("Grail CF");
        await Assert.That(updated.GetProperty("deactivationDate").GetString()).IsEqualTo("2026-01-31");
        await Assert.That(TagNames(updated)).IsEmpty();
        await Assert.That(deleted.GetString()).IsEqualTo(Id(created));
        await AssertNoBikesAsync(client);
    }

    [Test]
    [Arguments("brand", "")]
    [Arguments("model", " ")]
    public async Task MissingRequiredTextNamesTheFieldWithoutARule(string field, string value)
    {
        var client = await CreateUserClientAsync();

        var root = await PostAsync(client, CreateBikeMutation, new { input = With(BikeInput(), field, value) });

        await AssertValidationRuleAsync(root, field, rule: null);
        await AssertNoBikesAsync(client);
    }

    [Test]
    [Arguments("brand", Equipment.MaxNameLength)]
    [Arguments("model", Equipment.MaxNameLength)]
    [Arguments("nickname", Equipment.MaxNameLength)]
    [Arguments("description", Equipment.MaxDescriptionLength)]
    public async Task OverlongTextNamesTheTooLongRuleAndLimit(string field, int maxLength)
    {
        var client = await CreateUserClientAsync();

        var root = await PostAsync(client, CreateBikeMutation, new
        {
            input = With(BikeInput(), field, new string('a', maxLength + 1)),
        });

        await AssertValidationRuleAsync(root, field, ValidationErrors.TooLongRule, maxLength);
        await AssertNoBikesAsync(client);
    }

    [Test]
    [Arguments("-1", EquipmentValidation.PriceNegativeRule)]
    [Arguments("-0.001", EquipmentValidation.PriceNegativeRule)]
    [Arguments("100000000", EquipmentValidation.PriceTooLargeRule)]
    [Arguments("99999999.995", EquipmentValidation.PriceTooLargeRule)]
    public async Task InvalidPriceNamesTheRule(string price, string rule)
    {
        var client = await CreateUserClientAsync();

        var root = await PostAsync(client, CreateBikeMutation, new
        {
            input = BikeInput(price: decimal.Parse(price, CultureInfo.InvariantCulture)),
        });

        await AssertValidationRuleAsync(root, "price", rule);
        await AssertNoBikesAsync(client);
    }

    [Test]
    public async Task DeactivationBeforePurchaseNamesTheRule()
    {
        var client = await CreateUserClientAsync();

        var root = await PostAsync(client, CreateBikeMutation, new
        {
            input = BikeInput(purchaseDate: "2025-05-01", deactivationDate: "2025-04-30"),
        });

        await AssertValidationRuleAsync(root, "deactivationDate", EquipmentValidation.DeactivationBeforePurchaseRule);
        await AssertNoBikesAsync(client);
    }

    [Test]
    public async Task AllErrorsOfOneInputAreReturnedTogether()
    {
        var client = await CreateUserClientAsync();

        var root = await PostAsync(client, CreateBikeMutation, new
        {
            input = BikeInput(brand: "", purchaseDate: "2025-05-01", deactivationDate: "2025-04-30", price: -1m),
        });

        await Assert.That(ErrorCodes(root)).IsEquivalentTo(Enumerable.Repeat(DomainErrors.ValidationCode, 3));
        await Assert.That(ErrorFields(root)).IsEquivalentTo(new[] { "brand", "price", "deactivationDate" });
        await AssertNoBikesAsync(client);
    }

    [Test]
    public async Task LargestStorablePriceIsAccepted()
    {
        var client = await CreateUserClientAsync();

        var created = await CreateBikeAsync(client, BikeInput(price: EquipmentValidation.MaxPrice));

        await Assert.That(created.GetProperty("price").GetDecimal()).IsEqualTo(EquipmentValidation.MaxPrice);
    }

    [Test]
    public async Task InvalidUpdateNamesTheFieldAndKeepsTheRecord()
    {
        var client = await CreateUserClientAsync();
        var bike = Id(await CreateBikeAsync(client, BikeInput(price: 100m)));

        var root = await PostAsync(client, UpdateBikeMutation, new
        {
            id = bike,
            input = BikeInput(price: EquipmentValidation.MaxPrice + 1),
        });

        var stored = (await DataAsync(client, BikePriceQuery, new { id = bike })).GetProperty("node");
        await AssertValidationRuleAsync(root, "price", EquipmentValidation.PriceTooLargeRule);
        await Assert.That(stored.GetProperty("price").GetDecimal()).IsEqualTo(100m);
    }

    [Test]
    public async Task PriceBeyondTheDecimalRangeIsRejected()
    {
        var client = await CreateUserClientAsync();

        var root = await PostAsync(client, CreateBikeMutation, new { input = With(BikeInput(), "price", 1e30) });

        await Assert.That(root.TryGetProperty("errors", out _)).IsTrue();
        await AssertNoBikesAsync(client);
    }

    [Test]
    public async Task DeleteClearsTheBicycleOnActivitiesIncludingSoftDeletedOnes()
    {
        var client = await CreateUserClientAsync();
        var bike = Id(await CreateBikeAsync(client));
        var active = Id(await CreateActivityAsync(client, ActivityInput(bikeId: bike)));
        var softDeleted = Id(await CreateActivityAsync(client, ActivityInput(bikeId: bike)));
        await DataAsync(client, DeleteActivityMutation, new { id = softDeleted });

        var deleted = (await DataAsync(client, DeleteBikeMutation, new { id = bike })).GetProperty("deleteBike");

        var activity = (await DataAsync(client, ActivityNodeQuery, new { id = active })).GetProperty("node");
        await Assert.That(deleted.GetString()).IsEqualTo(bike);
        await Assert.That(IsNull(activity.GetProperty("bike"))).IsTrue();
        await Assert.That(Nodes(await DataAsync(client, ActivitiesQuery), "activities").Count).IsEqualTo(1);
    }

    [Test]
    public async Task ListIsOrderedByBrandAndModel()
    {
        var client = await CreateUserClientAsync();
        await CreateBikeAsync(client, BikeInput("Specialized", "Tarmac"));
        await CreateBikeAsync(client, BikeInput("Canyon", "Ultimate"));
        await CreateBikeAsync(client, BikeInput("Canyon", "Grail"));

        var models = Nodes(await DataAsync(client, BikesQuery), "bikes").Select(v => v.GetProperty("model").GetString()!).ToList();

        await Assert.That(models).IsEquivalentTo(new[] { "Grail", "Ultimate", "Tarmac" }, TUnit.Assertions.Enums.CollectionOrdering.Matching);
    }

    private static async Task AssertNoBikesAsync(HttpClient client) =>
        await Assert.That(Nodes(await DataAsync(client, BikesQuery), "bikes").Count).IsEqualTo(0);
}
