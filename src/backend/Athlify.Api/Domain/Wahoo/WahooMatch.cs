using Athlify.Model.Activities;

namespace Athlify.Api.Domain.Wahoo;

/// <summary>The manual activity a ride may be the same as.</summary>
public sealed record WahooMatch(
    [property: ID<Activity>] int ActivityId,
    DateTime Date,
    int Time,
    double Distance);
