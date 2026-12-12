using Athlify.Model.Common;
using Athlify.Model.Gadgets;
using Athlify.Model.Tags;
using Athlify.Model.Bikes;

namespace Athlify.Model.Activities;

/// <summary>
/// One cycling session, or the merge of several (<see cref="Source.Merged"/>). Deleting it is a soft delete: <see cref="DeletedAt"/> is set and the named query
/// filter <c>NotDeleted</c> hides it everywhere, so a later Wahoo synchronization can still recognize it.
/// </summary>
public class Activity : Entity, IOwned
{
    public const int MaxNameLength = 150;
    public const int MaxDescriptionLength = 2000;

    public int UserId { get; set; }

    /// <summary>Date and start time.</summary>
    public DateTime Date { get; set; }

    public int? TypeId { get; set; }

    public ActivityType? Type { get; set; }

    /// <summary>Duration in seconds.</summary>
    public int Time { get; set; }

    /// <summary>Seconds from the start to the end, stops included; empty means the same as <see cref="Time"/>.</summary>
    public int? ElapsedTime { get; set; }

    /// <summary>Distance in kilometers.</summary>
    public double Distance { get; set; }

    /// <summary>km/h, calculated from <see cref="Distance"/> and <see cref="Time"/>; never client input.</summary>
    public double? AverageSpeed { get; private set; }

    /// <summary>Elevation gain in meters.</summary>
    public double? ElevationGain { get; set; }

    /// <summary>Training Stress Score; imported or entered by the user, Athlify does not calculate it yet.</summary>
    public double? Tss { get; set; }

    /// <summary>The optional title of the activity, up to <see cref="MaxNameLength"/> characters; <see cref="Description"/> holds the longer text.</summary>
    public string? Name { get; set; }

    public string? Description { get; set; }
    public int? HeartRateMin { get; set; }
    public int? HeartRateMax { get; set; }
    public int? HeartRateAverage { get; set; }
    /// <summary>Mood from 1 (very bad) to 5 (very good).</summary>
    public int? Mood { get; set; }

    /// <summary>Subjective effort from 1 to 10.</summary>
    public int? Effort { get; set; }

    /// <summary>Wind from 1 (calm) to 5 (stormy).</summary>
    public int? Wind { get; set; }
    public Source Source { get; set; } = Source.Manual;

    /// <summary>External Wahoo workout id; set only by the Wahoo synchronization.</summary>
    public long? WahooWorkoutId { get; set; }

    public DateTime? DeletedAt { get; set; }

    public int? BikeId { get; set; }

    public Bike? Bike { get; set; }

    public int? MergedIntoId { get; set; }

    /// <summary>
    /// The merged activity this original belongs to. The named query filter <c>NotMergeMember</c> hides such
    /// originals, so only the merged activity is listed and counted; changed only through the merge mutations.
    /// </summary>
    public Activity? MergedInto { get; set; }

    /// <summary>The originals of a merged activity (<see cref="Source.Merged"/>); empty for every other activity.</summary>
    public ICollection<Activity> MergedActivities { get; set; } = [];

    public ICollection<Tag> Tags { get; set; } = [];

    public ICollection<Gadget> Gadgets { get; set; } = [];

    public void Recalculate()
    {
        AverageSpeed = Time > 0 ? Distance / (Time / 3600.0) : null;
    }
}
