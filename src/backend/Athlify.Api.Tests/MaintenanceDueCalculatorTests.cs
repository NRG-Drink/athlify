using Athlify.Api.Domain.Vehicles;

namespace Athlify.Api.Tests;

public class MaintenanceDueCalculatorTests
{
    private static readonly DateOnly Today = new(2025, 6, 30);
    private readonly MaintenanceDueCalculator _calculator = new();

    private static MaintenanceFacts Facts(
        double? intervalDistance = null,
        int? intervalDays = null,
        DateOnly? lastServiceDate = null,
        DateOnly? purchaseDate = null,
        DateOnly? deactivationDate = null) =>
        new(intervalDistance, intervalDays, lastServiceDate, purchaseDate, deactivationDate);

    [Test]
    public async Task BelowDueSoonShareIsOk()
    {
        var progress = _calculator.Evaluate(Facts(intervalDistance: 1000), 899.9, Today);

        await Assert.That(progress.Status).IsEqualTo(MaintenanceStatus.Ok);
        await Assert.That(progress.DistanceSinceService).IsEqualTo(899.9);
    }

    [Test]
    [Arguments(900.0, MaintenanceStatus.DueSoon)]
    [Arguments(999.9, MaintenanceStatus.DueSoon)]
    [Arguments(1000.0, MaintenanceStatus.Due)]
    [Arguments(2500.0, MaintenanceStatus.Due)]
    public async Task DistanceThresholdsAreInclusive(double distance, MaintenanceStatus expected)
    {
        var progress = _calculator.Evaluate(Facts(intervalDistance: 1000), distance, Today);

        await Assert.That(progress.Status).IsEqualTo(expected);
    }

    [Test]
    [Arguments(8, MaintenanceStatus.Ok)]
    [Arguments(9, MaintenanceStatus.DueSoon)]
    [Arguments(10, MaintenanceStatus.Due)]
    public async Task DayThresholdsAreInclusive(int daysAgo, MaintenanceStatus expected)
    {
        var progress = _calculator.Evaluate(Facts(intervalDays: 10, lastServiceDate: Today.AddDays(-daysAgo)), 0, Today);

        await Assert.That(progress.Status).IsEqualTo(expected);
    }

    [Test]
    public async Task WorstIntervalWins()
    {
        var daysDue = _calculator.Evaluate(
            Facts(intervalDistance: 1000, intervalDays: 10, lastServiceDate: Today.AddDays(-10)), 100, Today);
        var distanceDue = _calculator.Evaluate(
            Facts(intervalDistance: 1000, intervalDays: 10, lastServiceDate: Today.AddDays(-1)), 1000, Today);
        var distanceDueSoon = _calculator.Evaluate(
            Facts(intervalDistance: 1000, intervalDays: 10, lastServiceDate: Today.AddDays(-1)), 950, Today);

        await Assert.That(daysDue.Status).IsEqualTo(MaintenanceStatus.Due);
        await Assert.That(distanceDue.Status).IsEqualTo(MaintenanceStatus.Due);
        await Assert.That(distanceDueSoon.Status).IsEqualTo(MaintenanceStatus.DueSoon);
    }

    [Test]
    public async Task DaysFallBackToPurchaseDate()
    {
        var fromService = _calculator.Evaluate(
            Facts(intervalDays: 100, lastServiceDate: Today.AddDays(-10), purchaseDate: Today.AddDays(-30)), 0, Today);
        var fromPurchase = _calculator.Evaluate(Facts(intervalDays: 100, purchaseDate: Today.AddDays(-30)), 0, Today);
        var withoutDates = _calculator.Evaluate(Facts(intervalDays: 100), 0, Today);

        await Assert.That(fromService.DaysSinceService).IsEqualTo(10);
        await Assert.That(fromPurchase.DaysSinceService).IsEqualTo(30);
        await Assert.That(withoutDates.DaysSinceService).IsNull();
    }

    [Test]
    public async Task UnknownOnlyWhenNoIntervalCanBeEvaluated()
    {
        var daysWithoutDates = _calculator.Evaluate(Facts(intervalDays: 100), 0, Today);
        var distanceDecides = _calculator.Evaluate(Facts(intervalDistance: 1000, intervalDays: 1), 100, Today);
        var noInterval = _calculator.Evaluate(Facts(), 100, Today);

        await Assert.That(daysWithoutDates.Status).IsEqualTo(MaintenanceStatus.Unknown);
        await Assert.That(distanceDecides.Status).IsEqualTo(MaintenanceStatus.Ok);
        await Assert.That(noInterval.Status).IsEqualTo(MaintenanceStatus.Unknown);
    }

    [Test]
    public async Task DeactivatedEquipmentIsInactive()
    {
        var deactivatedToday = _calculator.Evaluate(Facts(intervalDistance: 1000, deactivationDate: Today), 5000, Today);
        var deactivatedEarlier = _calculator.Evaluate(
            Facts(intervalDistance: 1000, deactivationDate: Today.AddDays(-100)), 0, Today);
        var deactivatedTomorrow = _calculator.Evaluate(
            Facts(intervalDistance: 1000, deactivationDate: Today.AddDays(1)), 5000, Today);

        await Assert.That(deactivatedToday.Status).IsEqualTo(MaintenanceStatus.Inactive);
        await Assert.That(deactivatedEarlier.Status).IsEqualTo(MaintenanceStatus.Inactive);
        await Assert.That(deactivatedTomorrow.Status).IsEqualTo(MaintenanceStatus.Due);
        await Assert.That(deactivatedToday.DistanceSinceService).IsEqualTo(5000);
    }

    [Test]
    public async Task FutureReferenceDateCountsZeroDays()
    {
        var progress = _calculator.Evaluate(Facts(intervalDays: 10, lastServiceDate: Today.AddDays(1)), 0, Today);

        await Assert.That(progress.DaysSinceService).IsEqualTo(0);
        await Assert.That(progress.Status).IsEqualTo(MaintenanceStatus.Ok);
    }

    [Test]
    public async Task ServiceStartsTheDayAfterTheService()
    {
        var start = _calculator.ServiceStartUtc(new DateOnly(2025, 6, 10));

        await Assert.That(start).IsEqualTo(new DateTime(2025, 6, 11, 0, 0, 0, DateTimeKind.Utc));
        await Assert.That(start!.Value.Kind).IsEqualTo(DateTimeKind.Utc);
        await Assert.That(_calculator.ServiceStartUtc(null)).IsNull();
    }
}
