using Athlify.Api.Domain.Common;

namespace Athlify.Api.Domain.Wahoo;

/// <summary>A Wahoo ride the user chose never to import. Kept when Wahoo is disconnected.</summary>
public class WahooSkippedWorkout : Entity, IOwned
{
    public int UserId { get; set; }

    /// <summary>External Wahoo workout id.</summary>
    public long WorkoutId { get; set; }
}
