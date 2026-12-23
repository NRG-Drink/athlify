using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.Maintenance;
using Athlify.Model.Bikes;
using static Athlify.Api.Tests.Infrastructure.DomainGraphQl;

namespace Athlify.Api.Tests.Maintenance;

[Category("#Unit")]
[Category("Domain")]
public class MaintenanceCycleTests : WebApiTestBase
{
    private readonly GraphQl _graphQl = new();
    private readonly DomainGraphQl _domainGraphQl = new();

    [Test]
    public async Task FutureServiceDateNamesFieldAndRule()
    {
        await using var factory = new GarageWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        var tomorrow = GarageWebApplicationFactory.Today.AddDays(1).ToString("yyyy-MM-dd");
        var dayAfterTomorrow = GarageWebApplicationFactory.Today.AddDays(2).ToString("yyyy-MM-dd");

        var accepted = await _domainGraphQl.CreateCycleAsync(client, _domainGraphQl.CycleInput(bikeId: bike, lastServiceDate: tomorrow));
        var rejected = await _graphQl.PostAsync(client, CreateCycleMutation, new
        {
            input = _domainGraphQl.CycleInput(bikeId: bike, name: "", lastServiceDate: dayAfterTomorrow),
        });
        var updated = await _graphQl.PostAsync(client, UpdateCycleMutation, new
        {
            id = _domainGraphQl.Id(accepted),
            input = _domainGraphQl.CycleInput(bikeId: bike, lastServiceDate: dayAfterTomorrow),
        });
        var stored = await _graphQl.DataAsync(client, "query { bikes { nodes { maintenanceCycles { lastServiceDate } } } }");

        await Assert.That(accepted.GetProperty("lastServiceDate").GetString()).IsEqualTo(tomorrow);
        await _graphQl.AssertValidationRuleAsync(rejected, "lastServiceDate", MaintenanceCycleValidation.DateInFutureRule);
        await _graphQl.AssertValidationRuleAsync(rejected, "name", null);
        await _graphQl.AssertValidationRuleAsync(updated, "lastServiceDate", MaintenanceCycleValidation.DateInFutureRule);
        await Assert.That(_graphQl.Nodes(stored, "bikes").Single().GetProperty("maintenanceCycles").EnumerateArray()
            .Select(c => c.GetProperty("lastServiceDate").GetString()!)).IsEquivalentTo([tomorrow]);
    }

    [Test]
    public async Task CycleBelongsToABicycleOrAGadget()
    {
        var client = await CreateUserClientAsync();
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        var gadget = _domainGraphQl.Id(await _domainGraphQl.CreateGadgetAsync(client));

        var forBike = await _domainGraphQl.CreateCycleAsync(client, _domainGraphQl.CycleInput(bikeId: bike));
        var forGadget = await _domainGraphQl.CreateCycleAsync(client, _domainGraphQl.CycleInput(gadgetId: gadget, name: "Battery", intervalDistance: null, intervalDays: 365));
        var moved = (await _graphQl.DataAsync(client, UpdateCycleMutation, new
        {
            id = _domainGraphQl.Id(forBike),
            input = _domainGraphQl.CycleInput(gadgetId: gadget, name: "Firmware", intervalDistance: null, intervalDays: 90),
        })).GetProperty("updateMaintenanceCycle");
        var garage = await _graphQl.DataAsync(client, """
            query { bikes { nodes { maintenanceCycles { id } } } gadgets { nodes { maintenanceCycles { id name } } } }
            """);

        await Assert.That(_domainGraphQl.Id(forBike.GetProperty("bike"))).IsEqualTo(bike);
        await Assert.That(_graphQl.IsNull(forBike.GetProperty("gadget"))).IsTrue();
        await Assert.That(forBike.GetProperty("lastServiceDate").GetString()).IsEqualTo("2026-09-01");
        await Assert.That(_domainGraphQl.Id(forGadget.GetProperty("gadget"))).IsEqualTo(gadget);
        await Assert.That(_graphQl.IsNull(moved.GetProperty("bike"))).IsTrue();
        await Assert.That(_domainGraphQl.Id(moved.GetProperty("gadget"))).IsEqualTo(gadget);
        await Assert.That(_graphQl.Nodes(garage, "bikes").Single().GetProperty("maintenanceCycles").GetArrayLength()).IsEqualTo(0);
        await Assert.That(_graphQl.Nodes(garage, "gadgets").Single().GetProperty("maintenanceCycles").GetArrayLength()).IsEqualTo(2);
    }

    [Test]
    public async Task InvalidValuesNameTheFieldAndRule()
    {
        var client = await CreateUserClientAsync();
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        var gadget = _domainGraphQl.Id(await _domainGraphQl.CreateGadgetAsync(client));
        var cases = new (object Input, string Field, string? Rule, int? MaxLength)[]
        {
            (_domainGraphQl.CycleInput(), "bikeId", MaintenanceCycleValidation.ExactlyOneParentRule, null),
            (_domainGraphQl.CycleInput(bikeId: bike, gadgetId: gadget), "bikeId", MaintenanceCycleValidation.ExactlyOneParentRule, null),
            (_domainGraphQl.CycleInput(bikeId: bike, intervalDistance: null, intervalDays: null),
                "intervalDistance", MaintenanceCycleValidation.IntervalRequiredRule, null),
            (_domainGraphQl.CycleInput(bikeId: bike, intervalDistance: 0), "intervalDistance", MaintenanceCycleValidation.IntervalNotPositiveRule, null),
            (_domainGraphQl.CycleInput(bikeId: bike, intervalDistance: -5), "intervalDistance", MaintenanceCycleValidation.IntervalNotPositiveRule, null),
            (_domainGraphQl.CycleInput(bikeId: bike, intervalDistance: null, intervalDays: 0),
                "intervalDays", MaintenanceCycleValidation.IntervalNotPositiveRule, null),
            (_domainGraphQl.CycleInput(bikeId: bike, name: " "), "name", null, null),
            (_domainGraphQl.CycleInput(bikeId: bike, name: new string('a', MaintenanceCycle.MaxNameLength + 1)),
                "name", ValidationErrors.TooLongRule, MaintenanceCycle.MaxNameLength),
            (_domainGraphQl.CycleInput(bikeId: bike, description: new string('a', MaintenanceCycle.MaxDescriptionLength + 1)),
                "description", ValidationErrors.TooLongRule, MaintenanceCycle.MaxDescriptionLength),
        };

        foreach (var (input, field, rule, maxLength) in cases)
        {
            var root = await _graphQl.PostAsync(client, CreateCycleMutation, new { input });
            await _graphQl.AssertValidationRuleAsync(root, field, rule, maxLength);
        }

        var garage = await _graphQl.DataAsync(client, """
            query { bikes { nodes { maintenanceCycles { id } } } gadgets { nodes { maintenanceCycles { id } } } }
            """);
        await Assert.That(_graphQl.Nodes(garage, "bikes").Single().GetProperty("maintenanceCycles").GetArrayLength()).IsEqualTo(0);
        await Assert.That(_graphQl.Nodes(garage, "gadgets").Single().GetProperty("maintenanceCycles").GetArrayLength()).IsEqualTo(0);
    }

    [Test]
    public async Task MissingIntervalIsOneErrorAndErrorsAreReturnedTogether()
    {
        var client = await CreateUserClientAsync();
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));

        var missingInterval = await _graphQl.PostAsync(client, CreateCycleMutation, new
        {
            input = _domainGraphQl.CycleInput(bikeId: bike, intervalDistance: null, intervalDays: null),
        });
        var several = await _graphQl.PostAsync(client, CreateCycleMutation, new
        {
            input = _domainGraphQl.CycleInput(name: " ", intervalDistance: null, intervalDays: null),
        });

        await Assert.That(_graphQl.ErrorCodes(missingInterval).Count).IsEqualTo(1);
        await Assert.That(_graphQl.ErrorFields(several)).IsEquivalentTo(
            ["bikeId", "name", "intervalDistance"]);
        await Assert.That(_graphQl.ErrorCodes(several)).IsEquivalentTo(Enumerable.Repeat(DomainGraphQLException.ValidationCode, 3));
    }

    [Test]
    public async Task DeletingTheParentDeletesItsCycles()
    {
        var client = await CreateUserClientAsync();
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        var gadget = _domainGraphQl.Id(await _domainGraphQl.CreateGadgetAsync(client));
        var bikeCycle = _domainGraphQl.Id(await _domainGraphQl.CreateCycleAsync(client, _domainGraphQl.CycleInput(bikeId: bike)));
        var gadgetCycle = _domainGraphQl.Id(await _domainGraphQl.CreateCycleAsync(client, _domainGraphQl.CycleInput(gadgetId: gadget)));

        await _graphQl.DataAsync(client, DeleteBikeMutation, new { id = bike });
        await _graphQl.DataAsync(client, DeleteGadgetMutation, new { id = gadget });

        await Assert.That(_graphQl.IsNull((await _graphQl.DataAsync(client, CycleNodeQuery, new { id = bikeCycle })).GetProperty("node"))).IsTrue();
        await Assert.That(_graphQl.IsNull((await _graphQl.DataAsync(client, CycleNodeQuery, new { id = gadgetCycle })).GetProperty("node"))).IsTrue();
    }

    [Test]
    public async Task ForeignCycleOrParentBehavesAsMissing()
    {
        var luca = await CreateUserClientAsync();
        var mia = await CreateUserClientAsync("mia@example.com");
        var lucasBike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(luca));
        var cycle = _domainGraphQl.Id(await _domainGraphQl.CreateCycleAsync(luca, _domainGraphQl.CycleInput(bikeId: lucasBike)));

        var node = (await _graphQl.DataAsync(mia, CycleNodeQuery, new { id = cycle })).GetProperty("node");
        var update = (await _graphQl.DataAsync(mia, UpdateCycleMutation, new { id = cycle, input = _domainGraphQl.CycleInput(bikeId: lucasBike) }))
            .GetProperty("updateMaintenanceCycle");
        var delete = (await _graphQl.DataAsync(mia, "mutation($id: ID!) { deleteMaintenanceCycle(id: $id) }", new { id = cycle }))
            .GetProperty("deleteMaintenanceCycle");
        var onForeignBike = await _graphQl.PostAsync(mia, CreateCycleMutation, new { input = _domainGraphQl.CycleInput(bikeId: lucasBike) });

        await Assert.That(_graphQl.IsNull(node)).IsTrue();
        await Assert.That(_graphQl.IsNull(update)).IsTrue();
        await Assert.That(_graphQl.IsNull(delete)).IsTrue();
        await Assert.That(_graphQl.ErrorCodes(onForeignBike)).Contains(DomainGraphQLException.ValidationCode);
        await Assert.That(_graphQl.IsNull((await _graphQl.DataAsync(luca, CycleNodeQuery, new { id = cycle })).GetProperty("node"))).IsFalse();
    }
}
