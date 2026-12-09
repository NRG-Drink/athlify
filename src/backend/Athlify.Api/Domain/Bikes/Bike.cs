using Athlify.Api.Domain.Activities;
using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.Events;
using Athlify.Api.Domain.Gadgets;
using Athlify.Api.Domain.Tags;

namespace Athlify.Api.Domain.Bikes;

/// <summary>A bicycle in the Garage.</summary>
public class Bike : Equipment
{
    /// <summary>Gadgets mounted on this bicycle; edited from the gadget.</summary>
    public ICollection<Gadget> Gadgets { get; set; } = [];

    // Only used to clear the bicycle on its activities when it is deleted.
    public ICollection<Activity> Activities { get; set; } = [];

    // Only used to clear the bicycle on its events when it is deleted.
    public ICollection<Event> Events { get; set; } = [];
}

/// <summary>Client input for a <see cref="Bike"/>; the fields are those every piece of equipment has.</summary>
public record BikeInput : EquipmentInput;
