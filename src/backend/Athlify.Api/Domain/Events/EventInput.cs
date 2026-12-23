using Athlify.Model.Bikes;
using Athlify.Model.Events;
using Athlify.Model.Gadgets;

namespace Athlify.Api.Domain.Events;

/// <summary>Client input for an <see cref="Event"/>; at most one of bike and gadget.</summary>
public sealed record EventInput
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
