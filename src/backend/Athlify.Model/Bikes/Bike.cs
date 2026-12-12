using Athlify.Model.Activities;
using Athlify.Model.Common;
using Athlify.Model.Events;
using Athlify.Model.Gadgets;
using Athlify.Model.Tags;

namespace Athlify.Model.Bikes;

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
