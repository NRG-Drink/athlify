using Athlify.Model.Events;
using Athlify.Seed.Core;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Seed.Seeders.Help;

/// <summary>The events that explain <see cref="HelpSeason"/>; clearing removes every event of the user.</summary>
public sealed class HelpEventSeeder(HelpSeason season, SampleTypes sampleTypes) : ISeeder
{
    /// <summary>An event of the season: weeks before the race, weekday from Monday with 0, length in days and the model of the bicycle it concerns.</summary>
    private sealed record Sample(string TypeKey, string Name, string Description, int Week, int Weekday, int Days = 1, string? BikeModel = null);

    private static readonly Sample[] Samples =
    [
        new(EventType.GoalKey, "Club time trial", "Aim for a new personal best.", 50, 6),
        new(EventType.BreakKey, "Family holiday", "No riding planned.", HelpSeason.HolidayWeek, 0, Days: 7),
        new(EventType.RepairKey, "New brake pads", "Front and rear.", 34, 5, BikeModel: "Chamonix"),
        new(EventType.CrashKey, "Slipped on wet leaves", "Scratches only, the bike is fine.", 29, 5, BikeModel: "Diverge"),
        new(EventType.RepairKey, "Wheel trued", "Loose spoke on the rear wheel.", 28, 1, BikeModel: "Diverge"),
        new(EventType.OtherKey, "Bike fit", "Saddle and cleats adjusted.", 20, 2, BikeModel: "Ultimate"),
        new(EventType.IllnessKey, "Winter cold", "A week off the bike.", HelpSeason.IllnessWeek, 2, Days: 6),
        new(EventType.RepairKey, "New chain and cassette", "Done at the local workshop.", 8, 4, BikeModel: "Ultimate"),
        new(EventType.GoalKey, "Lake Gran Fondo", "The goal of the season.", 0, 6),
    ];

    public string Name => "help-events";
    public IReadOnlyCollection<string> DependsOn => ["help-bikes"];
    public string? Profile => HelpProfile.Name;

    public string Describe(SeedVolumes volumes) => $"{Samples.Length} events that explain the season of the help. Same for every size.";

    public async Task<int> SeedAsync(SeedContext context, CancellationToken cancellationToken)
    {
        var types = await sampleTypes.GetEventTypesAsync(context, cancellationToken);
        var bikes = await context.Db.Bikes.ToListAsync(cancellationToken);
        var events = Samples.Select(sample => new Event
        {
            UserId = context.UserId,
            Name = sample.Name,
            Description = sample.Description,
            Type = types.FirstOrDefault(type => type.SystemKey == sample.TypeKey) ?? types[0],
            StartDate = season.Day(context.ReferenceDate, sample.Week, sample.Weekday),
            EndDate = sample.Days > 1 ? season.Day(context.ReferenceDate, sample.Week, sample.Weekday + sample.Days - 1) : null,
            Bike = bikes.Find(bike => bike.Model == sample.BikeModel),
        });

        context.Db.Events.AddRange(events);
        await context.Db.SaveChangesAsync(cancellationToken);
        return Samples.Length;
    }

    public Task<int> ClearAsync(SeedContext context, CancellationToken cancellationToken)
        => context.Db.Events.ExecuteDeleteAsync(cancellationToken);

    public Task<int> CountAsync(SeedContext context, CancellationToken cancellationToken)
        => context.Db.Events.CountAsync(cancellationToken);
}
