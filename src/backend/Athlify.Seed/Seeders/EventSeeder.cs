using Athlify.Model.Events;
using Athlify.Seed.Core;
using Bogus;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Seed.Seeders;

/// <summary>Events from a fixed list, spread over the years before the reference date.</summary>
public sealed class EventSeeder(SampleTypes sampleTypes) : ISeeder
{
    /// <summary>How far back the events start.</summary>
    private const int Years = 6;

    /// <summary>An event of the list, with the key of its initial Event type.</summary>
    private sealed record Sample(string TypeKey, string Name, string Description);

    private static readonly Sample[] Samples =
    [
        new(EventType.GoalKey, "Spring century", "160 km in one go."),
        new(EventType.RepairKey, "New chain and cassette", "Done at the local workshop."),
        new(EventType.IllnessKey, "Winter cold", "A few days off the bike."),
        new(EventType.GoalKey, "Mountain pass weekend", "Two passes in two days."),
        new(EventType.BreakKey, "Family holiday", "No riding planned."),
        new(EventType.InjuryKey, "Sore knee", "Lowered the saddle and took it easy."),
        new(EventType.CrashKey, "Slipped on wet leaves", "Scratches only, the bike is fine."),
        new(EventType.RepairKey, "Wheel trued", "Loose spoke on the rear wheel."),
        new(EventType.GoalKey, "Club time trial", "Aim for a new personal best."),
        new(EventType.OtherKey, "Bike fit", "Saddle and cleats adjusted."),
    ];

    public string Name => "events";
    public IReadOnlyCollection<string> DependsOn => [];
    public string? Profile => null;

    public string Describe(SeedVolumes volumes) => $"{volumes.Events} events over the {Years} years before the reference date.";

    public async Task<int> SeedAsync(SeedContext context, CancellationToken cancellationToken)
    {
        var types = await sampleTypes.GetEventTypesAsync(context, cancellationToken);
        var from = context.ReferenceDate.AddYears(-Years);
        var index = 0;
        var events = new Faker<Event>()
            .CustomInstantiator(_ => new Event())
            .UseSeed(context.SubSeed(Name))
            .RuleFor(databaseEvent => databaseEvent.UserId, _ => context.UserId)
            .Rules((_, databaseEvent) =>
            {
                var sample = Samples[index++ % Samples.Length];
                databaseEvent.Name = sample.Name;
                databaseEvent.Description = sample.Description;
                databaseEvent.Type = types.FirstOrDefault(type => type.SystemKey == sample.TypeKey) ?? types[0];
            })
            .RuleFor(databaseEvent => databaseEvent.StartDate, faker => faker.Date.BetweenDateOnly(from, context.ReferenceDate))
            .RuleFor(
                databaseEvent => databaseEvent.EndDate,
                (faker, databaseEvent) => faker.Random.Bool()
                    ? databaseEvent.StartDate.AddDays(faker.Random.Int(1, 14))
                    : null)
            .Generate(context.Volumes.Events);

        context.Db.Events.AddRange(events);
        await context.Db.SaveChangesAsync(cancellationToken);
        return events.Count;
    }

    public Task<int> ClearAsync(SeedContext context, CancellationToken cancellationToken) =>
        context.Db.Events.ExecuteDeleteAsync(cancellationToken);

    public Task<int> CountAsync(SeedContext context, CancellationToken cancellationToken) =>
        context.Db.Events.CountAsync(cancellationToken);
}
