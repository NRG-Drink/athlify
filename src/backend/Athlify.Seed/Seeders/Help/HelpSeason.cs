namespace Athlify.Seed.Seeders.Help;

/// <summary>
/// The season that the pictures and examples of the help show: a year of steady riding, then five months of training
/// for a race on the Sunday eight days before the week of the reference date, and one easy week after it.
/// </summary>
public sealed class HelpSeason
{
    /// <summary>Weeks before the race with which the data starts.</summary>
    public const int FirstWeek = 74;

    /// <summary>Weeks before the race with which the training starts.</summary>
    public const int TrainingWeeks = 21;

    /// <summary>The week of the cold, in weeks before the race.</summary>
    public const int IllnessWeek = 13;

    /// <summary>The week of the holiday, in weeks before the race.</summary>
    public const int HolidayWeek = 42;

    private const int DaysPerWeek = 7;
    private const int Saturday = 5;
    private const int Sunday = 6;

    /// <summary>TSS per week, from 21 weeks before the race to the last week before it; every fourth week is easier.</summary>
    private static readonly int[] TrainingLoads =
        [180, 200, 220, 140, 230, 250, 270, 170, 40, 190, 270, 300, 330, 200, 340, 370, 400, 240, 430, 440, 210];

    /// <summary>TSS per week in a steady month.</summary>
    private static readonly int[] SteadyLoads = [120, 180, 170, 150];

    private static readonly (int Day, HelpRideKind Kind, double Share)[] TrainingWeek =
    [
        (1, HelpRideKind.Intervals, 0.2),
        (3, HelpRideKind.Steady, 0.2),
        (Saturday, HelpRideKind.Easy, 0.2),
        (Sunday, HelpRideKind.Long, 0.4),
    ];

    private static readonly (int Day, HelpRideKind Kind, double Share)[] SteadyWeek =
    [
        (2, HelpRideKind.Commute, 0.25),
        (Saturday, HelpRideKind.Steady, 0.25),
        (Sunday, HelpRideKind.Long, 0.5),
    ];

    private static readonly (int Day, HelpRideKind Kind, double Tss)[] RaceWeek =
    [
        (1, HelpRideKind.Intervals, 45),
        (3, HelpRideKind.Steady, 35),
        (Saturday, HelpRideKind.Easy, 20),
        (Sunday, HelpRideKind.Race, 285),
    ];

    private static readonly (int Day, HelpRideKind Kind, double Tss)[] RecoveryWeek =
    [
        (2, HelpRideKind.Easy, 25),
        (Saturday, HelpRideKind.Steady, 35),
    ];

    public DateOnly RaceDay(DateOnly referenceDate) => Day(referenceDate, weeksBeforeRace: 0, Sunday);

    /// <summary>A day of the season; the weekday counts from Monday with 0.</summary>
    public DateOnly Day(DateOnly referenceDate, int weeksBeforeRace, int weekday)
    {
        var monday = referenceDate.AddDays(-(((int)referenceDate.DayOfWeek + 6) % DaysPerWeek));
        return monday.AddDays(-DaysPerWeek * (weeksBeforeRace + 2) + weekday);
    }

    /// <summary>Every ride of the season, oldest first.</summary>
    public IReadOnlyList<HelpRide> Rides(DateOnly referenceDate)
        => Enumerable.Range(-1, FirstWeek + 2)
            .Reverse()
            .SelectMany(week => Week(week).Select(ride => new HelpRide(Day(referenceDate, week, ride.Day), ride.Kind, ride.Tss)))
            .ToList();

    private static IEnumerable<(int Day, HelpRideKind Kind, double Tss)> Week(int weeksBeforeRace)
        => weeksBeforeRace switch
        {
            < 0 => RecoveryWeek,
            0 => RaceWeek,
            IllnessWeek => [(1, HelpRideKind.Easy, 40)],
            HolidayWeek => [],
            <= TrainingWeeks => Split(TrainingWeek, TrainingLoads[TrainingWeeks - weeksBeforeRace]),
            _ => Split(SteadyWeek, SteadyLoads[weeksBeforeRace % SteadyLoads.Length] * SeasonalShare(weeksBeforeRace)),
        };

    private static IEnumerable<(int Day, HelpRideKind Kind, double Tss)> Split(
        (int Day, HelpRideKind Kind, double Share)[] week,
        double load)
        => week.Select(ride => (ride.Day, ride.Kind, Math.Round(load * ride.Share)));

    /// <summary>How much of the steady load is ridden in spring, summer, autumn and winter.</summary>
    private static double SeasonalShare(int weeksBeforeRace)
        => weeksBeforeRace switch
        {
            > 66 => 0.65,
            > 40 => 1.0,
            > 30 => 1.1,
            > 24 => 0.9,
            _ => 0.6,
        };
}
