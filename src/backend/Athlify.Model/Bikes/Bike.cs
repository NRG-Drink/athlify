using Athlify.Model.Activities;
using Athlify.Model.Common;
using Athlify.Model.Events;
using Athlify.Model.Gadgets;

namespace Athlify.Model.Bikes;

/// <summary>A bicycle in the Garage.</summary>
public sealed class Bike : Equipment
{
    /// <summary>Gadgets mounted on this bicycle; edited from the gadget.</summary>
    public ICollection<Gadget> Gadgets { get; set; } = [];

    /// <summary>Used to clear the bicycle on its activities when it is deleted.</summary>
    public ICollection<Activity> Activities { get; set; } = [];

    /// <summary>Used to clear the bicycle on its Events when it is deleted.</summary>
    public ICollection<Event> Events { get; set; } = [];
}
