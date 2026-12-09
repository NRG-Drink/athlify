using Athlify.Api.Domain.Body;
using Athlify.Seed.Core;
using Bogus;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Seed.Seeders;

/// <summary>A realistic series of body measurements that walks back from yesterday, with gaps and evening measurements.</summary>
public sealed class BodyStatsSeeder : ISeeder
{
    public string Name => "body-stats";
    public IReadOnlyCollection<string> DependsOn => [];
    public string? Profile => null;

    public string Describe(SeedVolumes volumes) => $"{volumes.BodyStats} body measurements back from yesterday, with gaps and evening values.";

    public async Task<int> SeedAsync(SeedContext context, CancellationToken cancellationToken)
    {
        var random = new Randomizer(context.SubSeed(Name));
        var measurementTimes = CreateMeasurementTimes(random, context.ReferenceDateTime, context.Volumes.BodyStats);

        var weight = 72.0;
        var bodyFat = 16.0;
        var muscle = 40.0;
        var water = 60.0;
        var boneMass = 3.2;
        var entries = new List<BodyStats>();
        foreach (var measurementTime in measurementTimes)
        {
            weight = Math.Clamp(weight + random.Double(-0.6, 0.6), 60, 90);
            bodyFat = Math.Clamp(bodyFat + random.Double(-0.3, 0.3), 8, 30);
            muscle = Math.Clamp(muscle + random.Double(-0.2, 0.2), 30, 50);
            water = Math.Clamp(water + random.Double(-0.4, 0.4), 50, 65);
            boneMass = Math.Clamp(boneMass + random.Double(-0.05, 0.05), 3.0, 3.4);

            entries.Add(new BodyStats
            {
                UserId = context.UserId,
                Date = measurementTime,
                Weight = Math.Round(weight, 1),
                BodyFatPercentage = Math.Round(bodyFat, 1),
                MusclePercentage = Math.Round(muscle, 1),
                WaterPercentage = Math.Round(water, 1),
                BoneMass = Math.Round(boneMass, 1),
            });
        }

        context.Db.BodyStats.AddRange(entries);
        await context.Db.SaveChangesAsync(cancellationToken);
        return entries.Count;
    }

    public Task<int> ClearAsync(SeedContext context, CancellationToken cancellationToken) =>
        context.Db.BodyStats.ExecuteDeleteAsync(cancellationToken);

    public Task<int> CountAsync(SeedContext context, CancellationToken cancellationToken) =>
        context.Db.BodyStats.CountAsync(cancellationToken);

    private static List<DateTime> CreateMeasurementTimes(Randomizer random, DateTime today, int numberOfEntries)
    {
        var times = new List<DateTime>();
        var day = today.AddDays(-1);
        while (times.Count < numberOfEntries)
        {
            if (random.Bool(0.06f))
            {
                day = day.AddDays(-random.Int(2, 6));
                continue;
            }

            if (!random.Bool(0.15f))
            {
                times.Add(day.AddHours(random.Double(5.5, 10)));
                if (times.Count < numberOfEntries && random.Bool(0.15f))
                {
                    times.Add(day.AddHours(random.Double(17, 22.5)));
                }
            }

            day = day.AddDays(-1);
        }

        times.Sort();
        return times;
    }
}
