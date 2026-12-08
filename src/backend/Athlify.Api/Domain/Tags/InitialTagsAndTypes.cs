using Athlify.Api.Database;
using Athlify.Api.Domain.Activities;
using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.Events;
using Athlify.Api.Domain.Users;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Tags;

/// <summary>
/// The tags, activity types and Event types every new user starts with, copied into their own rows in their language. Adding
/// them again only fills the gaps: types are recognized by their key, tags by their name.
/// </summary>
public sealed class InitialTagsAndTypes
{
    /// <summary>An activity type of the initial set.</summary>
    public sealed record InitialType(string Key, string GermanName, string EnglishName);

    /// <summary>An Event type of the initial set.</summary>
    public sealed record InitialEventType(string Key, string GermanName, string EnglishName, TagColor Color);

    /// <summary>A tag of the initial set.</summary>
    public sealed record InitialTag(string GermanName, string EnglishName);

    public IReadOnlyList<InitialType> Types { get; } =
    [
        new(ActivityType.RoadKey, "Strasse", "Road"),
        new(ActivityType.MountainKey, "Mountainbike", "Mountain"),
        new(ActivityType.GravelKey, "Gravel", "Gravel"),
        new(ActivityType.IndoorKey, "Indoor", "Indoor"),
    ];

    public IReadOnlyList<InitialEventType> EventTypes { get; } =
    [
        new(EventType.CrashKey, "Sturz", "Crash", TagColor.Orange),
        new(EventType.InjuryKey, "Verletzung", "Injury", TagColor.Orange),
        new(EventType.IllnessKey, "Krankheit", "Illness", TagColor.Orange),
        new(EventType.RepairKey, "Reparatur", "Repair", TagColor.Purple),
        new(EventType.BreakKey, "Pause", "Break", TagColor.Purple),
        new(EventType.GoalKey, "Ziel", "Goal", TagColor.Blue),
        new(EventType.OtherKey, "Sonstiges", "Other", TagColor.Purple),
    ];

    public IReadOnlyList<InitialTag> Tags { get; } =
    [
        new("Pendeln", "Commute"),
        new("Training", "Training"),
        new("Rennen", "Race"),
        new("Erholung", "Recovery"),
        new("Gruppenausfahrt", "Group ride"),
        new("Urlaub", "Vacation"),
    ];

    /// <summary>Adds what the user lacks to the context; the caller saves. Existing entries stay as they are.</summary>
    public async Task AddMissingAsync(
        AthlifyDbContext db,
        int userId,
        Language language,
        CancellationToken cancellationToken)
    {
        var types = await db.ActivityTypes
            .IgnoreQueryFilters([AthlifyDbContext.OwnerFilter])
            .Where(t => t.UserId == userId)
            .ToListAsync(cancellationToken);
        var keys = types.Select(t => t.SystemKey).ToHashSet();
        var typeNames = types.Select(t => t.NormalizedName).ToHashSet();
        foreach (var initial in Types.Where(i => !keys.Contains(i.Key)))
        {
            var name = Name(language, initial.GermanName, initial.EnglishName);
            if (typeNames.Contains(UserListEntry.Normalize(name)))
            {
                continue;
            }

            var type = new ActivityType { UserId = userId, SystemKey = initial.Key };
            type.Rename(name);
            db.ActivityTypes.Add(type);
        }

        var eventTypes = await db.EventTypes
            .IgnoreQueryFilters([AthlifyDbContext.OwnerFilter])
            .Where(t => t.UserId == userId)
            .ToListAsync(cancellationToken);
        var eventKeys = eventTypes.Select(t => t.SystemKey).ToHashSet();
        var eventTypeNames = eventTypes.Select(t => t.NormalizedName).ToHashSet();
        foreach (var initial in EventTypes.Where(i => !eventKeys.Contains(i.Key)))
        {
            var name = Name(language, initial.GermanName, initial.EnglishName);
            if (eventTypeNames.Contains(UserListEntry.Normalize(name)))
            {
                continue;
            }

            var type = new EventType { UserId = userId, SystemKey = initial.Key, Color = initial.Color };
            type.Rename(name);
            db.EventTypes.Add(type);
        }

        var tags = await db.Tags
            .IgnoreQueryFilters([AthlifyDbContext.OwnerFilter])
            .Where(t => t.UserId == userId)
            .ToListAsync(cancellationToken);
        var tagNames = tags.Select(t => t.NormalizedName).ToHashSet();
        foreach (var initial in Tags)
        {
            var name = Name(language, initial.GermanName, initial.EnglishName);
            if (tagNames.Contains(UserListEntry.Normalize(name)))
            {
                continue;
            }

            var tag = new Tag { UserId = userId };
            tag.Rename(name);
            db.Tags.Add(tag);
        }
    }

    private string Name(Language language, string german, string english) =>
        language == Language.En ? english : german;
}
