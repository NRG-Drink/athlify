using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.Equipment;
using System.Globalization;
using static Athlify.Api.Tests.Infrastructure.DomainGraphQl;

namespace Athlify.Api.Tests.Bikes;

[Category("#Unit")]
[Category("Domain")]
public class BikeTests : WebApiTestBase
{
    private readonly GraphQl _graphQl = new();
    private readonly DomainGraphQl _domainGraphQl = new();

    private const string BikesQuery = "query { bikes { nodes { id brand model } } }";
    private const string BikePriceQuery = "query($id: ID!) { node(id: $id) { ... on Bike { price } } }";

    [Test]
    public async Task CreateUpdateAndDeleteRoundTrip()
    {
        var client = await CreateUserClientAsync();
        var race = _domainGraphQl.Id(await _domainGraphQl.CreateTagAsync(client, "race"));

        var created = await _domainGraphQl.CreateBikeAsync(client, _domainGraphQl.BikeInput(
            brand: "Canyon", model: "Grail", purchaseDate: "2024-03-01", price: 2499.90m, tagIds: [race]));
        var updated = (await _graphQl.DataAsync(client, UpdateBikeMutation, new
        {
            id = _domainGraphQl.Id(created),
            input = _domainGraphQl.BikeInput(brand: "Canyon", model: "Grail CF", purchaseDate: "2024-03-01", deactivationDate: "2026-01-31"),
        })).GetProperty("updateBike");
        var deleted = (await _graphQl.DataAsync(client, DeleteBikeMutation, new { id = _domainGraphQl.Id(created) })).GetProperty("deleteBike");

        await Assert.That(created.GetProperty("purchaseDate").GetString()).IsEqualTo("2024-03-01");
        await Assert.That(created.GetProperty("price").GetDecimal()).IsEqualTo(2499.90m);
        await Assert.That(created.GetProperty("source").GetString()).IsEqualTo("MANUAL");
        await Assert.That(_domainGraphQl.TagNames(created)).IsEquivalentTo(["race"]);
        await Assert.That(updated.GetProperty("model").GetString()).IsEqualTo("Grail CF");
        await Assert.That(updated.GetProperty("deactivationDate").GetString()).IsEqualTo("2026-01-31");
        await Assert.That(_domainGraphQl.TagNames(updated)).IsEmpty();
        await Assert.That(deleted.GetString()).IsEqualTo(_domainGraphQl.Id(created));
        await AssertNoBikesAsync(client);
    }

    [Test]
    [Arguments("brand", "")]
    [Arguments("model", " ")]
    public async Task MissingRequiredTextNamesTheFieldWithoutARule(string field, string value)
    {
        var client = await CreateUserClientAsync();

        var root = await _graphQl.PostAsync(client, CreateBikeMutation, new { input = _domainGraphQl.With(_domainGraphQl.BikeInput(), field, value) });

        await _graphQl.AssertValidationRuleAsync(root, field, rule: null);
        await AssertNoBikesAsync(client);
    }

    [Test]
    [Arguments("brand", Athlify.Model.Common.Equipment.MaxNameLength)]
    [Arguments("model", Athlify.Model.Common.Equipment.MaxNameLength)]
    [Arguments("nickname", Athlify.Model.Common.Equipment.MaxNameLength)]
    [Arguments("description", Athlify.Model.Common.Equipment.MaxDescriptionLength)]
    public async Task OverlongTextNamesTheTooLongRuleAndLimit(string field, int maxLength)
    {
        var client = await CreateUserClientAsync();

        var root = await _graphQl.PostAsync(client, CreateBikeMutation, new
        {
            input = _domainGraphQl.With(_domainGraphQl.BikeInput(), field, new string('a', maxLength + 1)),
        });

        await _graphQl.AssertValidationRuleAsync(root, field, ValidationErrors.TooLongRule, maxLength);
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

        var root = await _graphQl.PostAsync(client, CreateBikeMutation, new
        {
            input = _domainGraphQl.BikeInput(price: decimal.Parse(price, CultureInfo.InvariantCulture)),
        });

        await _graphQl.AssertValidationRuleAsync(root, "price", rule);
        await AssertNoBikesAsync(client);
    }

    [Test]
    public async Task DeactivationBeforePurchaseNamesTheRule()
    {
        var client = await CreateUserClientAsync();

        var root = await _graphQl.PostAsync(client, CreateBikeMutation, new
        {
            input = _domainGraphQl.BikeInput(purchaseDate: "2025-05-01", deactivationDate: "2025-04-30"),
        });

        await _graphQl.AssertValidationRuleAsync(root, "deactivationDate", EquipmentValidation.DeactivationBeforePurchaseRule);
        await AssertNoBikesAsync(client);
    }

    [Test]
    public async Task AllErrorsOfOneInputAreReturnedTogether()
    {
        var client = await CreateUserClientAsync();

        var root = await _graphQl.PostAsync(client, CreateBikeMutation, new
        {
            input = _domainGraphQl.BikeInput(brand: "", purchaseDate: "2025-05-01", deactivationDate: "2025-04-30", price: -1m),
        });

        await Assert.That(_graphQl.ErrorCodes(root)).IsEquivalentTo(Enumerable.Repeat(DomainGraphQLException.ValidationCode, 3));
        await Assert.That(_graphQl.ErrorFields(root)).IsEquivalentTo(["brand", "price", "deactivationDate"]);
        await AssertNoBikesAsync(client);
    }

    [Test]
    public async Task LargestStorablePriceIsAccepted()
    {
        var client = await CreateUserClientAsync();

        var created = await _domainGraphQl.CreateBikeAsync(client, _domainGraphQl.BikeInput(price: EquipmentValidation.MaxPrice));

        await Assert.That(created.GetProperty("price").GetDecimal()).IsEqualTo(EquipmentValidation.MaxPrice);
    }

    [Test]
    public async Task InvalidUpdateNamesTheFieldAndKeepsTheRecord()
    {
        var client = await CreateUserClientAsync();
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client, _domainGraphQl.BikeInput(price: 100m)));

        var root = await _graphQl.PostAsync(client, UpdateBikeMutation, new
        {
            id = bike,
            input = _domainGraphQl.BikeInput(price: EquipmentValidation.MaxPrice + 1),
        });

        var stored = (await _graphQl.DataAsync(client, BikePriceQuery, new { id = bike })).GetProperty("node");
        await _graphQl.AssertValidationRuleAsync(root, "price", EquipmentValidation.PriceTooLargeRule);
        await Assert.That(stored.GetProperty("price").GetDecimal()).IsEqualTo(100m);
    }

    [Test]
    public async Task PriceBeyondTheDecimalRangeIsRejected()
    {
        var client = await CreateUserClientAsync();

        var root = await _graphQl.PostAsync(client, CreateBikeMutation, new { input = _domainGraphQl.With(_domainGraphQl.BikeInput(), "price", 1e30) });

        await Assert.That(root.TryGetProperty("errors", out _)).IsTrue();
        await AssertNoBikesAsync(client);
    }

    [Test]
    public async Task DeleteClearsTheBicycleOnActivitiesIncludingSoftDeletedOnes()
    {
        var client = await CreateUserClientAsync();
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        var active = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(bikeId: bike)));
        var softDeleted = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(bikeId: bike)));
        await _graphQl.DataAsync(client, DeleteActivityMutation, new { id = softDeleted });

        var deleted = (await _graphQl.DataAsync(client, DeleteBikeMutation, new { id = bike })).GetProperty("deleteBike");

        var activity = (await _graphQl.DataAsync(client, ActivityNodeQuery, new { id = active })).GetProperty("node");
        await Assert.That(deleted.GetString()).IsEqualTo(bike);
        await Assert.That(_graphQl.IsNull(activity.GetProperty("bike"))).IsTrue();
        await Assert.That(_graphQl.Nodes(await _graphQl.DataAsync(client, ActivitiesQuery), "activities").Count).IsEqualTo(1);
    }

    [Test]
    public async Task ListIsOrderedByBrandAndModel()
    {
        var client = await CreateUserClientAsync();
        await _domainGraphQl.CreateBikeAsync(client, _domainGraphQl.BikeInput("Specialized", "Tarmac"));
        await _domainGraphQl.CreateBikeAsync(client, _domainGraphQl.BikeInput("Canyon", "Ultimate"));
        await _domainGraphQl.CreateBikeAsync(client, _domainGraphQl.BikeInput("Canyon", "Grail"));

        var models = _graphQl.Nodes(await _graphQl.DataAsync(client, BikesQuery), "bikes").Select(v => v.GetProperty("model").GetString()!).ToList();

        await Assert.That(models).IsEquivalentTo(["Grail", "Ultimate", "Tarmac"], TUnit.Assertions.Enums.CollectionOrdering.Matching);
    }

    private async Task AssertNoBikesAsync(HttpClient client)
        => await Assert.That(_graphQl.Nodes(await _graphQl.DataAsync(client, BikesQuery), "bikes").Count).IsEqualTo(0);
}
