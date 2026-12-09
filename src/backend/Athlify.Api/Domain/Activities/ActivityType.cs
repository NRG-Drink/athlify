using Athlify.Api.Domain.Common;

namespace Athlify.Api.Domain.Activities;

/// <summary>A kind of ride each user defines for themselves; an activity may have none.</summary>
public class ActivityType : UserListEntry
{
    public const string RoadKey = "road";
    public const string MountainKey = "mountain";
    public const string GravelKey = "gravel";
    public const string IndoorKey = "indoor";
    public const int MaxSystemKeyLength = 20;

    /// <summary>Stable key of a type from the initial set; it survives a rename. Empty for the user's own types.</summary>
    public string? SystemKey { get; set; }

    public ICollection<Activity> Activities { get; set; } = [];
}

/// <summary>Client input for an <see cref="ActivityType"/>.</summary>
public record ActivityTypeInput
{
    public string Name { get; set; } = string.Empty;
}
