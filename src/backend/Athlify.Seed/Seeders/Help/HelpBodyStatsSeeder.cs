using Athlify.Model.Body;
using Athlify.Seed.Core;
using Bogus;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Seed.Seeders.Help;

/// <summary>Two measurements a week over <see cref="HelpSeason"/>, with a weight that falls during the training.</summary>
public sealed class HelpBodyStatsSeeder(HelpSeason season) : ISeeder
{
    private const double StartWeight = 76;
    private const double TrainingWeight = 75.2;
    private const double RaceWeight = 72.4;

    /// <summary>The weekdays of the measurements, from Monday with 0.</summary>
    private static readonly int[] Weekdays = [0, 4];

    public string Name => "help-body-stats";
    public IReadOnlyCollection<string> DependsOn => [];
    public string? Profile => HelpProfile.Name;

    public string Describe(SeedVolumes volumes) => "Two body measurements a week over the season of the help. Same for every size.";

    public async Task<int> SeedAsync(SeedContext context, CancellationToken cancellationToken)
    {
        var random = new Randomizer(context.SubSeed(Name));
        var entries = Enumerable.Range(-1, HelpSeason.FirstWeek + 2)
            .Reverse()
            .SelectMany(week => Weekdays.Select(weekday => Create(context, random, week, weekday)))
            .ToList();

        context.Db.BodyStats.AddRange(entries);
        await context.Db.SaveChangesAsync(cancellationToken);
        return entries.Count;
    }

    public Task<int> ClearAsync(SeedContext context, CancellationToken cancellationToken)
        => context.Db.BodyStats.ExecuteDeleteAsync(cancellationToken);

    public Task<int> CountAsync(SeedContext context, CancellationToken cancellationToken)
        => context.Db.BodyStats.CountAsync(cancellationToken);

    private BodyStats Create(SeedContext context, Randomizer random, int week, int weekday)
    {
        var weight = WeightInWeek(week) + random.Double(-0.4, 0.4);
        var lost = StartWeight - weight;
        return new BodyStats
        {
            UserId = context.UserId,
            Date = season.Day(context.ReferenceDate, week, weekday).ToDateTime(new TimeOnly(5, random.Int(0, 59)), DateTimeKind.Utc),
            Weight = Math.Round(weight, 1),
            BodyFatPercentage = Math.Round(19 - 0.7 * lost, 1),
            MusclePercentage = Math.Round(40 + 0.4 * lost, 1),
            WaterPercentage = Math.Round(56 + 0.5 * lost, 1),
            BoneMass = 3.2,
        };
    }

    private static double WeightInWeek(int week)
        => week > HelpSeason.TrainingWeeks
            ? Between(TrainingWeight, StartWeight, (double)(week - HelpSeason.TrainingWeeks) / (HelpSeason.FirstWeek - HelpSeason.TrainingWeeks))
            : Between(RaceWeight, TrainingWeight, (double)Math.Max(week, 0) / HelpSeason.TrainingWeeks);

    private static double Between(double from, double to, double share) => from + (to - from) * share;
}
