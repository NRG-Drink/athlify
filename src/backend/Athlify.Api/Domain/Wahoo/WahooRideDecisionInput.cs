using Athlify.Model.Activities;

namespace Athlify.Api.Domain.Wahoo;

/// <summary>The user's choice for a possible duplicate; a ride without one stays for later.</summary>
public sealed record WahooRideDecisionInput
{
    public string WahooWorkoutId { get; set; } = string.Empty;
    public WahooDecisionAction Action { get; set; }

    [ID<Activity>]
    public int? ActivityId { get; set; }

    [ID<ActivityType>]
    public int? TypeId { get; set; }
}
