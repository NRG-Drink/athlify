using Athlify.Model.Activities;
using Athlify.Model.Bikes;
using Athlify.Model.Common;
using Athlify.Model.Events;

namespace Athlify.Model.Gadgets;

/// <summary>Additional equipment such as a bike computer or a heart-rate monitor.</summary>
public sealed class Gadget : Equipment
{
    /// <summary>The bicycles this gadget is mounted on.</summary>
    public ICollection<Bike> Bikes { get; set; } = [];

    /// <summary>Used to remove the links when the gadget is deleted.</summary>
    public ICollection<Activity> Activities { get; set; } = [];

    /// <summary>Used to clear the gadget on its Events when it is deleted.</summary>
    public ICollection<Event> Events { get; set; } = [];
}
