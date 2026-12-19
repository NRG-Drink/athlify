using Athlify.Model.Common;

namespace Athlify.Model.Wahoo;

/// <summary>A Wahoo ride the user chose never to import. Kept when Wahoo is disconnected.</summary>
public sealed class WahooSkippedWorkout : Entity, IOwned
{
    public int UserId { get; set; }

    /// <summary>External Wahoo workout id.</summary>
    public long WorkoutId { get; set; }
}
