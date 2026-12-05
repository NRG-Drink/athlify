using Athlify.Api.Domain.Common;

namespace Athlify.Api.Tests;

public class EquipmentUsageTests
{
    private const int Road = 1;
    private const int Gravel = 2;
    private const int Indoor = 3;
    private const int Computer = 7;
    private const int Spare = 8;

    private static DateTime Day(int day) => new(2025, 6, day, 8, 0, 0, DateTimeKind.Utc);

    private static readonly IReadOnlyList<ActivityUsage> Rides =
        [
            new ActivityUsage(Day(1), 10, Road, []),
            new ActivityUsage(Day(2), 20, Road, [Computer]),
            new ActivityUsage(Day(3), 5, null, [Computer]),
            new ActivityUsage(Day(4), 40, Gravel, []),
            new ActivityUsage(Day(5), 100, Indoor, []),
        ];

    private static readonly EquipmentUsage Usage = UsageWithComputer(purchased: null, deactivated: null);

    private static EquipmentUsage UsageWithComputer(int? purchased, int? deactivated) => new(
        Rides,
        new Dictionary<int, GadgetMounting>
        {
            [Computer] = new([Road, Indoor], Date(purchased), Date(deactivated)),
            [Spare] = new([], null, null),
        });

    private static DateOnly? Date(int? day) => day is { } value ? new DateOnly(2025, 6, value) : null;

    [Test]
    public async Task BicycleCountsItsOwnRides()
    {
        await Assert.That(Usage.DistanceOfVehicle(Road)).IsEqualTo(30);
        await Assert.That(Usage.DistanceOfVehicle(Gravel)).IsEqualTo(40);
        await Assert.That(Usage.DistanceOfVehicle(99)).IsEqualTo(0);
    }

    [Test]
    public async Task GadgetCountsOwnAndMountedBicycleRidesOnce()
    {
        await Assert.That(Usage.DistanceOfGadget(Computer)).IsEqualTo(10 + 20 + 5 + 100);
        await Assert.That(Usage.DistanceOfGadget(Spare)).IsEqualTo(0);
        await Assert.That(Usage.DistanceOfGadget(99)).IsEqualTo(0);
    }

    [Test]
    [Arguments(1, 5, 135)]
    [Arguments(2, null, 125)]
    [Arguments(null, 1, 35)]
    [Arguments(6, null, 25)]
    public async Task MountedRidesCountOnlyFromPurchaseToDeactivationDay(int? purchased, int? deactivated, double expected)
    {
        var usage = UsageWithComputer(purchased, deactivated);

        await Assert.That(usage.DistanceOfGadget(Computer)).IsEqualTo(expected);
        await Assert.That(usage.DistanceOfVehicle(Road)).IsEqualTo(30);
    }

    [Test]
    public async Task ServiceStartAndPurchaseDayBothLimitMountedRides()
    {
        await Assert.That(UsageWithComputer(2, null).DistanceOfGadget(Computer, Date(3))).IsEqualTo(5 + 100);
        await Assert.That(UsageWithComputer(5, null).DistanceOfGadget(Computer, Date(2))).IsEqualTo(20 + 5 + 100);
    }

    [Test]
    public async Task FromExcludesEarlierRides()
    {
        await Assert.That(Usage.DistanceOfVehicle(Road, Date(2))).IsEqualTo(20);
        await Assert.That(Usage.DistanceOfGadget(Computer, Date(3))).IsEqualTo(5 + 100);
        await Assert.That(Usage.DistanceOfGadget(Computer, Date(6))).IsEqualTo(0);
    }
}
