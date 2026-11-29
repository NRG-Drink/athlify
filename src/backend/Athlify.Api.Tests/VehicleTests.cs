using Athlify.Api.Domain.Common;
using System.Globalization;
using static Athlify.Api.Tests.DomainGraphQl;
using static Athlify.Api.Tests.GraphQl;

namespace Athlify.Api.Tests;

public class VehicleTests : WebApiTestBase
{
    private const string VehiclesQuery = "query { vehicles { nodes { id brand model } } }";
    private const string VehiclePriceQuery = "query($id: ID!) { node(id: $id) { ... on Vehicle { price } } }";

    [Test]
    public async Task CreateUpdateAndDeleteRoundTrip()
    {
        var client = await CreateUserClientAsync();
        var race = Id(await CreateTagAsync(client, "race"));

        var created = await CreateVehicleAsync(client, VehicleInput(
            brand: "Canyon", model: "Grail", purchaseDate: "2024-03-01", price: 2499.90m, tagIds: [race]));
        var updated = (await DataAsync(client, UpdateVehicleMutation, new
        {
            id = Id(created),
            input = VehicleInput(brand: "Canyon", model: "Grail CF", purchaseDate: "2024-03-01", deactivationDate: "2026-01-31"),
        })).GetProperty("updateVehicle");
        var deleted = (await DataAsync(client, DeleteVehicleMutation, new { id = Id(created) })).GetProperty("deleteVehicle");

        await Assert.That(created.GetProperty("purchaseDate").GetString()).IsEqualTo("2024-03-01");
        await Assert.That(created.GetProperty("price").GetDecimal()).IsEqualTo(2499.90m);
        await Assert.That(created.GetProperty("source").GetString()).IsEqualTo("MANUAL");
        await Assert.That(TagNames(created)).IsEquivalentTo(new[] { "race" });
        await Assert.That(updated.GetProperty("model").GetString()).IsEqualTo("Grail CF");
        await Assert.That(updated.GetProperty("deactivationDate").GetString()).IsEqualTo("2026-01-31");
        await Assert.That(TagNames(updated)).IsEmpty();
        await Assert.That(deleted.GetString()).IsEqualTo(Id(created));
        await AssertNoVehiclesAsync(client);
    }

    [Test]
    [Arguments("brand", "")]
    [Arguments("model", " ")]
    public async Task MissingRequiredTextNamesTheFieldWithoutARule(string field, string value)
    {
        var client = await CreateUserClientAsync();

        var root = await PostAsync(client, CreateVehicleMutation, new { input = With(VehicleInput(), field, value) });

        await AssertValidationRuleAsync(root, field, rule: null);
        await AssertNoVehiclesAsync(client);
    }

    [Test]
    [Arguments("brand", EquipmentValidation.MaxNameLength)]
    [Arguments("model", EquipmentValidation.MaxNameLength)]
    [Arguments("nickname", EquipmentValidation.MaxNameLength)]
    [Arguments("description", EquipmentValidation.MaxDescriptionLength)]
    public async Task OverlongTextNamesTheTooLongRuleAndLimit(string field, int maxLength)
    {
        var client = await CreateUserClientAsync();

        var root = await PostAsync(client, CreateVehicleMutation, new
        {
            input = With(VehicleInput(), field, new string('a', maxLength + 1)),
        });

        await AssertValidationRuleAsync(root, field, ValidationErrors.TooLongRule, maxLength);
        await AssertNoVehiclesAsync(client);
    }

    [Test]
    [Arguments("-1", EquipmentValidation.PriceNegativeRule)]
    [Arguments("-0.001", EquipmentValidation.PriceNegativeRule)]
    [Arguments("100000000", EquipmentValidation.PriceTooLargeRule)]
    [Arguments("99999999.995", EquipmentValidation.PriceTooLargeRule)]
    public async Task InvalidPriceNamesTheRule(string price, string rule)
    {
        var client = await CreateUserClientAsync();

        var root = await PostAsync(client, CreateVehicleMutation, new
        {
            input = VehicleInput(price: decimal.Parse(price, CultureInfo.InvariantCulture)),
        });

        await AssertValidationRuleAsync(root, "price", rule);
        await AssertNoVehiclesAsync(client);
    }

    [Test]
    public async Task DeactivationBeforePurchaseNamesTheRule()
    {
        var client = await CreateUserClientAsync();

        var root = await PostAsync(client, CreateVehicleMutation, new
        {
            input = VehicleInput(purchaseDate: "2025-05-01", deactivationDate: "2025-04-30"),
        });

        await AssertValidationRuleAsync(root, "deactivationDate", EquipmentValidation.DeactivationBeforePurchaseRule);
        await AssertNoVehiclesAsync(client);
    }

    [Test]
    public async Task AllErrorsOfOneInputAreReturnedTogether()
    {
        var client = await CreateUserClientAsync();

        var root = await PostAsync(client, CreateVehicleMutation, new
        {
            input = VehicleInput(brand: "", purchaseDate: "2025-05-01", deactivationDate: "2025-04-30", price: -1m),
        });

        await Assert.That(ErrorCodes(root)).IsEquivalentTo(Enumerable.Repeat(DomainErrors.ValidationCode, 3));
        await Assert.That(ErrorFields(root)).IsEquivalentTo(new[] { "brand", "price", "deactivationDate" });
        await AssertNoVehiclesAsync(client);
    }

    [Test]
    public async Task LargestStorablePriceIsAccepted()
    {
        var client = await CreateUserClientAsync();

        var created = await CreateVehicleAsync(client, VehicleInput(price: EquipmentValidation.MaxPrice));

        await Assert.That(created.GetProperty("price").GetDecimal()).IsEqualTo(EquipmentValidation.MaxPrice);
    }

    [Test]
    public async Task InvalidUpdateNamesTheFieldAndKeepsTheRecord()
    {
        var client = await CreateUserClientAsync();
        var vehicle = Id(await CreateVehicleAsync(client, VehicleInput(price: 100m)));

        var root = await PostAsync(client, UpdateVehicleMutation, new
        {
            id = vehicle,
            input = VehicleInput(price: EquipmentValidation.MaxPrice + 1),
        });

        var stored = (await DataAsync(client, VehiclePriceQuery, new { id = vehicle })).GetProperty("node");
        await AssertValidationRuleAsync(root, "price", EquipmentValidation.PriceTooLargeRule);
        await Assert.That(stored.GetProperty("price").GetDecimal()).IsEqualTo(100m);
    }

    [Test]
    public async Task PriceBeyondTheDecimalRangeIsRejected()
    {
        var client = await CreateUserClientAsync();

        var root = await PostAsync(client, CreateVehicleMutation, new { input = With(VehicleInput(), "price", 1e30) });

        await Assert.That(root.TryGetProperty("errors", out _)).IsTrue();
        await AssertNoVehiclesAsync(client);
    }

    [Test]
    public async Task DeleteClearsTheBicycleOnActivitiesIncludingSoftDeletedOnes()
    {
        var client = await CreateUserClientAsync();
        var vehicle = Id(await CreateVehicleAsync(client));
        var active = Id(await CreateActivityAsync(client, ActivityInput(vehicleId: vehicle)));
        var softDeleted = Id(await CreateActivityAsync(client, ActivityInput(vehicleId: vehicle)));
        await DataAsync(client, DeleteActivityMutation, new { id = softDeleted });

        var deleted = (await DataAsync(client, DeleteVehicleMutation, new { id = vehicle })).GetProperty("deleteVehicle");

        var activity = (await DataAsync(client, ActivityNodeQuery, new { id = active })).GetProperty("node");
        await Assert.That(deleted.GetString()).IsEqualTo(vehicle);
        await Assert.That(IsNull(activity.GetProperty("vehicle"))).IsTrue();
        await Assert.That(Nodes(await DataAsync(client, ActivitiesQuery), "activities").Count).IsEqualTo(1);
    }

    [Test]
    public async Task ListIsOrderedByBrandAndModel()
    {
        var client = await CreateUserClientAsync();
        await CreateVehicleAsync(client, VehicleInput("Specialized", "Tarmac"));
        await CreateVehicleAsync(client, VehicleInput("Canyon", "Ultimate"));
        await CreateVehicleAsync(client, VehicleInput("Canyon", "Grail"));

        var models = Nodes(await DataAsync(client, VehiclesQuery), "vehicles").Select(v => v.GetProperty("model").GetString()!).ToList();

        await Assert.That(models).IsEquivalentTo(new[] { "Grail", "Ultimate", "Tarmac" }, TUnit.Assertions.Enums.CollectionOrdering.Matching);
    }

    private static async Task AssertNoVehiclesAsync(HttpClient client) =>
        await Assert.That(Nodes(await DataAsync(client, VehiclesQuery), "vehicles").Count).IsEqualTo(0);
}
