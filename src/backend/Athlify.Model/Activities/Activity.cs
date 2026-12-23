using Athlify.Model.Bikes;
using Athlify.Model.Common;
using Athlify.Model.Gadgets;
using Athlify.Model.Tags;

namespace Athlify.Model.Activities;

/// <summary>One cycling session, or a merge of several; deleting is a soft delete.</summary>
public sealed class Activity : Entity, IOwned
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

    /// <summary>Seconds from start to end, stops included; empty means <see cref="Time"/>.</summary>
    public int? ElapsedTime { get; set; }

    /// <summary>Distance in kilometers.</summary>
    public double Distance { get; set; }

    /// <summary>km/h, calculated from <see cref="Distance"/> and <see cref="Time"/>; never client input.</summary>
    public double? AverageSpeed { get; private set; }

    /// <summary>Elevation gain in meters.</summary>
    public double? ElevationGain { get; set; }

    /// <summary>Training Stress Score; imported or entered by the user, Athlify does not calculate it yet.</summary>
    public double? Tss { get; set; }

    /// <summary>Optional title, up to <see cref="MaxNameLength"/> characters.</summary>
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

    /// <summary>The merged activity this original belongs to.</summary>
    public Activity? MergedInto { get; set; }

    /// <summary>Originals of a merged activity.</summary>
    public ICollection<Activity> MergedActivities { get; set; } = [];

    public ICollection<Tag> Tags { get; set; } = [];

    public ICollection<Gadget> Gadgets { get; set; } = [];

    public void Recalculate() => AverageSpeed = Time > 0 ? Distance / (Time / 3600.0) : null;
}
