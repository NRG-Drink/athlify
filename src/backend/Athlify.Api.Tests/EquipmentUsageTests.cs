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

    private static readonly EquipmentUsage Usage = new(
        [
            new ActivityUsage(Day(1), 10, Road, []),
            new ActivityUsage(Day(2), 20, Road, [Computer]),
            new ActivityUsage(Day(3), 5, null, [Computer]),
            new ActivityUsage(Day(4), 40, Gravel, []),
            new ActivityUsage(Day(5), 100, Indoor, []),
        ],
        new Dictionary<int, IReadOnlyList<int>> { [Computer] = [Road, Indoor], [Spare] = [] });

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
    public async Task FromExcludesEarlierRides()
    {
        await Assert.That(Usage.DistanceOfVehicle(Road, Day(2))).IsEqualTo(20);
        await Assert.That(Usage.DistanceOfGadget(Computer, Day(3))).IsEqualTo(5 + 100);
        await Assert.That(Usage.DistanceOfGadget(Computer, Day(6))).IsEqualTo(0);
    }
}
