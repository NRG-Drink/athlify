using Athlify.Api.Domain.Events;
using Athlify.Seed.Core;
using Bogus;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Seed.Seeders;

/// <summary>Random events over the six years before the reference date.</summary>
public sealed class EventSeeder(SampleTypes sampleTypes) : ISeeder
{
    public string Name => "events";
    public IReadOnlyCollection<string> DependsOn => [];
    public string? Profile => null;

    public string Describe(SeedVolumes volumes) => $"{volumes.Events} events over the six years before the reference date.";

    public async Task<int> SeedAsync(SeedContext context, CancellationToken cancellationToken)
    {
        var types = await sampleTypes.GetEventTypesAsync(context, cancellationToken);
        var from = context.ReferenceDate.AddYears(-6);
        var events = new Faker<Event>()
            .UseSeed(context.SubSeed(Name))
            .RuleFor(databaseEvent => databaseEvent.UserId, _ => context.UserId)
            .RuleFor(databaseEvent => databaseEvent.Name, faker => faker.Lorem.Sentence(4))
            .RuleFor(databaseEvent => databaseEvent.Type, faker => faker.PickRandom(types))
            .RuleFor(databaseEvent => databaseEvent.Description, faker => faker.Lorem.Sentence())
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
