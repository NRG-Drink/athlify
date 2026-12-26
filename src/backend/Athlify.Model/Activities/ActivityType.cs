using Athlify.Model.Common;
using Athlify.Model.Tags;

namespace Athlify.Model.Activities;

/// <summary>A kind of ride each user defines for themselves; an activity may have none.</summary>
public sealed class ActivityType : UserListEntry
{
    public const string RoadKey = "road";
    public const string MountainKey = "mountain";
    public const string GravelKey = "gravel";
    public const string IndoorKey = "indoor";
    public const int MaxSystemKeyLength = 20;

    /// <summary>Stable key of an initial type; empty for the user's own types.</summary>
    public string? SystemKey { get; set; }

    /// <summary>The colour of the type's chip.</summary>
    public TagColor Color { get; set; }

    public ICollection<Activity> Activities { get; set; } = [];
}
