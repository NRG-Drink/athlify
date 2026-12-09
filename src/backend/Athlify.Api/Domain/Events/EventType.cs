using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.Tags;

namespace Athlify.Api.Domain.Events;

/// <summary>A kind of Event each user defines for themselves; an Event may have none.</summary>
public class EventType : UserListEntry
{
    public const string CrashKey = "crash";
    public const string InjuryKey = "injury";
    public const string IllnessKey = "illness";
    public const string RepairKey = "repair";
    public const string BreakKey = "break";
    public const string GoalKey = "goal";
    public const string OtherKey = "other";
    public const int MaxSystemKeyLength = 20;

    /// <summary>Stable key of a type from the initial set; it survives a rename. Empty for the user's own types.</summary>
    public string? SystemKey { get; set; }

    /// <summary>The colour of the type's markers in the Dashboard charts.</summary>
    public TagColor Color { get; set; }

    public ICollection<Event> Events { get; set; } = [];
}

/// <summary>Client input for an <see cref="EventType"/>.</summary>
public record EventTypeInput
{
    public string Name { get; set; } = string.Empty;
    public TagColor? Color { get; set; }
}
