using Athlify.Model.Activities;
using Athlify.Model.Bikes;
using Athlify.Model.Common;
using Athlify.Model.Events;

namespace Athlify.Model.Gadgets;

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
