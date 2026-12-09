using Athlify.Api.Domain.Activities;
using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.Bikes;
using Athlify.Api.Domain.Events;
using HotChocolate.Types.Relay;

namespace Athlify.Api.Domain.Gadgets;

/// <summary>Additional equipment such as a bike computer or a heart-rate monitor.</summary>
public class Gadget : Equipment
{
    /// <summary>The bicycles this gadget is mounted on.</summary>
    public ICollection<Bike> Bikes { get; set; } = [];

    // Only used to remove the links when the gadget is deleted.
    public ICollection<Activity> Activities { get; set; } = [];

    // Only used to clear the gadget on its events when it is deleted.
    public ICollection<Event> Events { get; set; } = [];
}

/// <summary>
/// Client input for a <see cref="Gadget"/>. <c>tagIds</c> and <c>bikeIds</c> are complete sets; the link
/// between gadgets and bicycles is edited from the gadget.
/// </summary>
public record GadgetInput : EquipmentInput
{
    [ID<Bike>]
    public IReadOnlyList<int> BikeIds { get; set; } = [];
}
