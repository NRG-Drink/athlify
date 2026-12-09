using Athlify.Api.Domain.Activities;
using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.Events;
using Athlify.Api.Domain.Tags;
using Athlify.Seed.Core;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Seed.Seeders;

/// <summary>
/// Finds or creates the user's activity and Event types of the initial set, so that types the user already has are
/// reused by key or name and never duplicated.
/// </summary>
public sealed class SampleTypes(InitialTagsAndTypes initial)
{
    public async Task<IReadOnlyDictionary<string, ActivityType>> GetActivityTypesAsync(
        SeedContext context,
        CancellationToken cancellationToken)
    {
        var existing = await context.Db.ActivityTypes.ToListAsync(cancellationToken);
        var types = new Dictionary<string, ActivityType>();
        var created = false;
        foreach (var definition in initial.Types)
        {
            var type = existing.FirstOrDefault(candidate => candidate.SystemKey == definition.Key)
                ?? existing.FirstOrDefault(candidate => candidate.NormalizedName == UserListEntry.Normalize(definition.EnglishName));
            if (type is null)
            {
                type = new ActivityType { UserId = context.UserId, SystemKey = definition.Key };
                type.Rename(definition.EnglishName);
                context.Db.ActivityTypes.Add(type);
                created = true;
            }

            types[definition.Key] = type;
        }

        await SaveWhenCreatedAsync(context, created, cancellationToken);
        return types;
    }

    public async Task<List<EventType>> GetEventTypesAsync(SeedContext context, CancellationToken cancellationToken)
    {
        var existing = await context.Db.EventTypes.ToListAsync(cancellationToken);
        var types = new List<EventType>();
        var created = false;
        foreach (var definition in initial.EventTypes)
        {
            var type = existing.FirstOrDefault(candidate => candidate.SystemKey == definition.Key)
                ?? existing.FirstOrDefault(candidate => candidate.NormalizedName == UserListEntry.Normalize(definition.EnglishName));
            if (type is null)
            {
                type = new EventType { UserId = context.UserId, SystemKey = definition.Key, Color = definition.Color };
                type.Rename(definition.EnglishName);
                context.Db.EventTypes.Add(type);
                created = true;
            }

            types.Add(type);
        }

        await SaveWhenCreatedAsync(context, created, cancellationToken);
        return types;
    }

    private static async Task SaveWhenCreatedAsync(SeedContext context, bool created, CancellationToken cancellationToken)
    {
        if (created)
        {
            await context.Db.SaveChangesAsync(cancellationToken);
        }
    }
}
