using Athlify.Api.Domain.Activities;
using Athlify.Api.Domain.Equipment;

namespace Athlify.Api.Tests.Equipment;

[Category("#Unit")]
[Category("Domain")]
public class EquipmentUsageTests
{
    private const int Road = 1;
    private const int Gravel = 2;
    private const int Indoor = 3;
    private const int Computer = 7;
    private const int Spare = 8;

    private static DateTime Day(int day) => new(2025, 6, day, 8, 0, 0, DateTimeKind.Utc);

    private static DateOnly Date(int day) => new(2025, 6, day);

    private static readonly EquipmentUsage Usage = new(
        [
            new ActivityUsage(Day(1), 10, 600, Road, []),
            new ActivityUsage(Day(2), 20, 1200, Road, [Computer]),
            new ActivityUsage(Day(3), 5, 300, null, [Computer]),
            new ActivityUsage(Day(4), 40, 2400, Gravel, []),
            new ActivityUsage(Day(5), 100, 6000, Indoor, []),
        ]);

    [Test]
    public async Task BicycleCountsItsOwnRides()
    {
        await Assert.That(Usage.DistanceOfBike(Road)).IsEqualTo(30);
        await Assert.That(Usage.DistanceOfBike(Gravel)).IsEqualTo(40);
        await Assert.That(Usage.DistanceOfBike(99)).IsEqualTo(0);
    }

    [Test]
    public async Task GadgetCountsOnlyTheActivitiesThatListIt()
    {
        await Assert.That(Usage.DistanceOfGadget(Computer)).IsEqualTo(20 + 5);
        await Assert.That(Usage.DistanceOfGadget(Spare)).IsEqualTo(0);
        await Assert.That(Usage.DistanceOfGadget(99)).IsEqualTo(0);
    }

    [Test]
    public async Task TotalTimeSumsTheMovingTimeOfTheLinkedActivities()
    {
        await Assert.That(Usage.TotalsOfBike(Road).Time).IsEqualTo(1800);
        await Assert.That(Usage.TotalsOfGadget(Computer).Time).IsEqualTo(1500);
        await Assert.That(Usage.TotalsOfGadget(Spare).Time).IsEqualTo(0);
    }

    [Test]
    public async Task FromExcludesEarlierRides()
    {
        await Assert.That(Usage.DistanceOfBike(Road, Date(2))).IsEqualTo(20);
        await Assert.That(Usage.DistanceOfGadget(Computer, Date(3))).IsEqualTo(5);
        await Assert.That(Usage.DistanceOfGadget(Computer, Date(6))).IsEqualTo(0);
    }
}
