using Athlify.Api.Domain.Equipment;
using Athlify.Model.Activities;
using Athlify.Model.Database;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Athlify.Api.Tests.Equipment;

[Category("#Unit")]
[Category("Domain")]
public class EquipmentUsageTests
{
    private readonly DomainGraphQl _domainGraphQl = new();

    private int _road;
    private int _gravel;
    private int _computer;
    private int _spare;

    private static DateOnly Date(int day) => new(2025, 6, day);

    private async Task<T> QueryAsync<T>(Func<EquipmentUsageQuery, AthlifyDbContext, Task<T>> query)
    {
        await using var factory = new SqliteWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        await _domainGraphQl.CreateBikeAsync(client, _domainGraphQl.BikeInput(model: "Road"));
        await _domainGraphQl.CreateBikeAsync(client, _domainGraphQl.BikeInput(model: "Gravel"));
        await _domainGraphQl.CreateGadgetAsync(client, _domainGraphQl.GadgetInput(model: "Computer"));
        await _domainGraphQl.CreateGadgetAsync(client, _domainGraphQl.GadgetInput(model: "Spare"));

        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        var road = await db.Bikes.IgnoreQueryFilters().SingleAsync(b => b.Model == "Road");
        var gravel = await db.Bikes.IgnoreQueryFilters().SingleAsync(b => b.Model == "Gravel");
        var computer = await db.Gadgets.IgnoreQueryFilters().SingleAsync(g => g.Model == "Computer");
        var spare = await db.Gadgets.IgnoreQueryFilters().SingleAsync(g => g.Model == "Spare");
        (_road, _gravel, _computer, _spare) = (road.Id, gravel.Id, computer.Id, spare.Id);

        Activity Ride(int day, double distance, int time, int? bikeId, params Athlify.Model.Gadgets.Gadget[] gadgets)
            => new()
            {
                UserId = road.UserId,
                Date = new DateTime(2025, 6, day, 8, 0, 0, DateTimeKind.Utc),
                Distance = distance,
                Time = time,
                BikeId = bikeId,
                Gadgets = [.. gadgets],
            };

        var deleted = Ride(2, 1000, 1000, road.Id, computer);
        deleted.DeletedAt = DateTime.UtcNow;
        db.Activities.AddRange(
            Ride(1, 10, 600, road.Id),
            Ride(2, 20, 1200, road.Id, computer),
            Ride(3, 5, 300, null, computer),
            Ride(4, 40, 2400, gravel.Id),
            deleted);
        await db.SaveChangesAsync();

        scope.ServiceProvider.GetRequiredService<IHttpContextAccessor>().HttpContext = new DefaultHttpContext
        {
            Request = { Headers = { [TestCurrentUser.Header] = road.UserId.ToString() } },
        };

        return await query(scope.ServiceProvider.GetRequiredService<EquipmentUsageQuery>(), db);
    }

    private Task<EquipmentUsage> UsageAsync()
        => QueryAsync((query, db) => query.LoadAsync(db, [_road, _gravel], [_computer, _spare], CancellationToken.None));

    private Task<ServiceDistances> DistancesAsync(params DateOnly?[] starts)
        => QueryAsync((query, db) => query.LoadServiceDistancesAsync(
            db, [_road, _gravel], [_computer, _spare], starts, CancellationToken.None));

    [Test]
    public async Task BicycleSumsItsOwnRides()
    {
        var usage = await UsageAsync();

        await Assert.That(usage.TotalsOfBike(_road)).IsEqualTo(new EquipmentTotals(30, 1800));
        await Assert.That(usage.TotalsOfBike(_gravel)).IsEqualTo(new EquipmentTotals(40, 2400));
    }

    [Test]
    public async Task GadgetSumsOnlyTheActivitiesThatListIt()
    {
        var usage = await UsageAsync();

        await Assert.That(usage.TotalsOfGadget(_computer)).IsEqualTo(new EquipmentTotals(25, 1500));
        await Assert.That(usage.TotalsOfGadget(_spare)).IsEqualTo(new EquipmentTotals(0, 0));
    }

    [Test]
    public async Task DistancesCountFromEachServiceStart()
    {
        var distances = await DistancesAsync(Date(3), Date(2), Date(5), null);

        await Assert.That(distances.OfBike(_road, null)).IsEqualTo(30);
        await Assert.That(distances.OfBike(_road, Date(2))).IsEqualTo(20);
        await Assert.That(distances.OfBike(_road, Date(3))).IsEqualTo(0);
        await Assert.That(distances.OfGadget(_computer, Date(3))).IsEqualTo(5);
        await Assert.That(distances.OfGadget(_computer, Date(5))).IsEqualTo(0);
        await Assert.That(distances.OfGadget(_spare, null)).IsEqualTo(0);
    }

    [Test]
    public async Task DistancesWithoutAnUnservicedCycleStartAtTheEarliestService()
    {
        var distances = await DistancesAsync(Date(2), Date(4));

        await Assert.That(distances.OfBike(_road, Date(2))).IsEqualTo(20);
        await Assert.That(distances.OfBike(_gravel, Date(4))).IsEqualTo(40);
        await Assert.That(distances.OfGadget(_computer, Date(2))).IsEqualTo(25);
    }
}
