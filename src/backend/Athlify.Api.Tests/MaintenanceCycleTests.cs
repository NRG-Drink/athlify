using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.Maintenance;
using Athlify.Model.Bikes;
using static Athlify.Api.Tests.DomainGraphQl;
using static Athlify.Api.Tests.GraphQl;

namespace Athlify.Api.Tests;

public class MaintenanceCycleTests : WebApiTestBase
{
    [Test]
    public async Task FutureServiceDateNamesFieldAndRule()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = Id(await CreateBikeAsync(client));
        var tomorrow = GarageWebApplicationFactory.Today.AddDays(1).ToString("yyyy-MM-dd");
        var dayAfterTomorrow = GarageWebApplicationFactory.Today.AddDays(2).ToString("yyyy-MM-dd");

        var accepted = await CreateCycleAsync(client, CycleInput(bikeId: bike, lastServiceDate: tomorrow));
        var rejected = await PostAsync(client, CreateCycleMutation, new
        {
            input = CycleInput(bikeId: bike, name: "", lastServiceDate: dayAfterTomorrow),
        });
        var updated = await PostAsync(client, UpdateCycleMutation, new
        {
            id = Id(accepted),
            input = CycleInput(bikeId: bike, lastServiceDate: dayAfterTomorrow),
        });
        var stored = await DataAsync(client, "query { bikes { nodes { maintenanceCycles { lastServiceDate } } } }");

        await Assert.That(accepted.GetProperty("lastServiceDate").GetString()).IsEqualTo(tomorrow);
        await AssertValidationRuleAsync(rejected, "lastServiceDate", MaintenanceCycleValidation.DateInFutureRule);
        await AssertValidationRuleAsync(rejected, "name", null);
        await AssertValidationRuleAsync(updated, "lastServiceDate", MaintenanceCycleValidation.DateInFutureRule);
        await Assert.That(Nodes(stored, "bikes").Single().GetProperty("maintenanceCycles").EnumerateArray()
            .Select(c => c.GetProperty("lastServiceDate").GetString()!)).IsEquivalentTo([tomorrow]);
    }

    [Test]
    public async Task CycleBelongsToABicycleOrAGadget()
    {
        var client = await CreateUserClientAsync();
        var bike = Id(await CreateBikeAsync(client));
        var gadget = Id(await CreateGadgetAsync(client));

        var forBike = await CreateCycleAsync(client, CycleInput(bikeId: bike));
        var forGadget = await CreateCycleAsync(client, CycleInput(gadgetId: gadget, name: "Battery", intervalDistance: null, intervalDays: 365));
        var moved = (await DataAsync(client, UpdateCycleMutation, new
        {
            id = Id(forBike),
            input = CycleInput(gadgetId: gadget, name: "Firmware", intervalDistance: null, intervalDays: 90),
        })).GetProperty("updateMaintenanceCycle");
        var garage = await DataAsync(client, """
            query { bikes { nodes { maintenanceCycles { id } } } gadgets { nodes { maintenanceCycles { id name } } } }
            """);

        await Assert.That(Id(forBike.GetProperty("bike"))).IsEqualTo(bike);
        await Assert.That(IsNull(forBike.GetProperty("gadget"))).IsTrue();
        await Assert.That(forBike.GetProperty("lastServiceDate").GetString()).IsEqualTo("2026-09-01");
        await Assert.That(Id(forGadget.GetProperty("gadget"))).IsEqualTo(gadget);
        await Assert.That(IsNull(moved.GetProperty("bike"))).IsTrue();
        await Assert.That(Id(moved.GetProperty("gadget"))).IsEqualTo(gadget);
        await Assert.That(Nodes(garage, "bikes").Single().GetProperty("maintenanceCycles").GetArrayLength()).IsEqualTo(0);
        await Assert.That(Nodes(garage, "gadgets").Single().GetProperty("maintenanceCycles").GetArrayLength()).IsEqualTo(2);
    }

    [Test]
    public async Task InvalidValuesNameTheFieldAndRule()
    {
        var client = await CreateUserClientAsync();
        var bike = Id(await CreateBikeAsync(client));
        var gadget = Id(await CreateGadgetAsync(client));
        var cases = new (object Input, string Field, string? Rule, int? MaxLength)[]
        {
            (CycleInput(), "bikeId", MaintenanceCycleValidation.ExactlyOneParentRule, null),
            (CycleInput(bikeId: bike, gadgetId: gadget), "bikeId", MaintenanceCycleValidation.ExactlyOneParentRule, null),
            (CycleInput(bikeId: bike, intervalDistance: null, intervalDays: null),
                "intervalDistance", MaintenanceCycleValidation.IntervalRequiredRule, null),
            (CycleInput(bikeId: bike, intervalDistance: 0), "intervalDistance", MaintenanceCycleValidation.IntervalNotPositiveRule, null),
            (CycleInput(bikeId: bike, intervalDistance: -5), "intervalDistance", MaintenanceCycleValidation.IntervalNotPositiveRule, null),
            (CycleInput(bikeId: bike, intervalDistance: null, intervalDays: 0),
                "intervalDays", MaintenanceCycleValidation.IntervalNotPositiveRule, null),
            (CycleInput(bikeId: bike, name: " "), "name", null, null),
            (CycleInput(bikeId: bike, name: new string('a', MaintenanceCycle.MaxNameLength + 1)),
                "name", ValidationErrors.TooLongRule, MaintenanceCycle.MaxNameLength),
            (CycleInput(bikeId: bike, description: new string('a', MaintenanceCycle.MaxDescriptionLength + 1)),
                "description", ValidationErrors.TooLongRule, MaintenanceCycle.MaxDescriptionLength),
        };

        foreach (var (input, field, rule, maxLength) in cases)
        {
            var root = await PostAsync(client, CreateCycleMutation, new { input });
            await AssertValidationRuleAsync(root, field, rule, maxLength);
        }

        var garage = await DataAsync(client, """
            query { bikes { nodes { maintenanceCycles { id } } } gadgets { nodes { maintenanceCycles { id } } } }
            """);
        await Assert.That(Nodes(garage, "bikes").Single().GetProperty("maintenanceCycles").GetArrayLength()).IsEqualTo(0);
        await Assert.That(Nodes(garage, "gadgets").Single().GetProperty("maintenanceCycles").GetArrayLength()).IsEqualTo(0);
    }

    [Test]
    public async Task MissingIntervalIsOneErrorAndErrorsAreReturnedTogether()
    {
        var client = await CreateUserClientAsync();
        var bike = Id(await CreateBikeAsync(client));

        var missingInterval = await PostAsync(client, CreateCycleMutation, new
        {
            input = CycleInput(bikeId: bike, intervalDistance: null, intervalDays: null),
        });
        var several = await PostAsync(client, CreateCycleMutation, new
        {
            input = CycleInput(name: " ", intervalDistance: null, intervalDays: null),
        });

        await Assert.That(ErrorCodes(missingInterval).Count).IsEqualTo(1);
        await Assert.That(ErrorFields(several)).IsEquivalentTo(
            ["bikeId", "name", "intervalDistance"]);
        await Assert.That(ErrorCodes(several)).IsEquivalentTo(Enumerable.Repeat(DomainErrors.ValidationCode, 3));
    }

    [Test]
    public async Task DeletingTheParentDeletesItsCycles()
    {
        var client = await CreateUserClientAsync();
        var bike = Id(await CreateBikeAsync(client));
        var gadget = Id(await CreateGadgetAsync(client));
        var bikeCycle = Id(await CreateCycleAsync(client, CycleInput(bikeId: bike)));
        var gadgetCycle = Id(await CreateCycleAsync(client, CycleInput(gadgetId: gadget)));

        await DataAsync(client, DeleteBikeMutation, new { id = bike });
        await DataAsync(client, DeleteGadgetMutation, new { id = gadget });

        await Assert.That(IsNull((await DataAsync(client, CycleNodeQuery, new { id = bikeCycle })).GetProperty("node"))).IsTrue();
        await Assert.That(IsNull((await DataAsync(client, CycleNodeQuery, new { id = gadgetCycle })).GetProperty("node"))).IsTrue();
    }

    [Test]
    public async Task ForeignCycleOrParentBehavesAsMissing()
    {
        var luca = await CreateUserClientAsync();
        var mia = await CreateUserClientAsync("mia@example.com");
        var lucasBike = Id(await CreateBikeAsync(luca));
        var cycle = Id(await CreateCycleAsync(luca, CycleInput(bikeId: lucasBike)));

        var node = (await DataAsync(mia, CycleNodeQuery, new { id = cycle })).GetProperty("node");
        var update = (await DataAsync(mia, UpdateCycleMutation, new { id = cycle, input = CycleInput(bikeId: lucasBike) }))
            .GetProperty("updateMaintenanceCycle");
        var delete = (await DataAsync(mia, "mutation($id: ID!) { deleteMaintenanceCycle(id: $id) }", new { id = cycle }))
            .GetProperty("deleteMaintenanceCycle");
        var onForeignBike = await PostAsync(mia, CreateCycleMutation, new { input = CycleInput(bikeId: lucasBike) });

        await Assert.That(IsNull(node)).IsTrue();
        await Assert.That(IsNull(update)).IsTrue();
        await Assert.That(IsNull(delete)).IsTrue();
        await Assert.That(ErrorCodes(onForeignBike)).Contains(DomainErrors.ValidationCode);
        await Assert.That(IsNull((await DataAsync(luca, CycleNodeQuery, new { id = cycle })).GetProperty("node"))).IsFalse();
    }
}
