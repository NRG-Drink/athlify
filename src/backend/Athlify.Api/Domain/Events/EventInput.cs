using Athlify.Api.Domain.Bikes;
using Athlify.Api.Domain.Gadgets;
using HotChocolate.Types.Relay;
using Athlify.Model.Bikes;
using Athlify.Model.Events;
using Athlify.Model.Gadgets;
using Athlify.Model.Tags;

namespace Athlify.Api.Domain.Events;

/// <summary>
/// Client input for an <see cref="Event"/>; <c>tagIds</c> is the complete set of tags. <c>bikeId</c> and
/// <c>gadgetId</c> are the optional equipment link: at most one of them may be set.
/// </summary>
public record EventInput
{
    public string Name { get; set; } = string.Empty;

    [ID<EventType>]
    public int? TypeId { get; set; }

    [ID<Bike>]
    public int? BikeId { get; set; }

    [ID<Gadget>]
    public int? GadgetId { get; set; }

    public string? Description { get; set; }
    public DateOnly StartDate { get; set; }
    public DateOnly? EndDate { get; set; }

    [ID<Tag>]
    public IReadOnlyList<int> TagIds { get; set; } = [];
}
