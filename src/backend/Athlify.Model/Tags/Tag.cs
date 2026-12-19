using Athlify.Model.Activities;
using Athlify.Model.Bikes;
using Athlify.Model.Common;
using Athlify.Model.Events;
using Athlify.Model.Gadgets;

namespace Athlify.Model.Tags;

/// <summary>A label defined per user and shared by activities, bicycles, gadgets and Events.</summary>
public sealed class Tag : UserListEntry
{
    /// <summary>The colour the user chose; empty for an automatic one.</summary>
    public TagColor? Color { get; set; }

    // Inverse sides of the n:m links, used to count and remove the links of a tag.
    public ICollection<Activity> Activities { get; set; } = [];

    public ICollection<Bike> Bikes { get; set; } = [];

    public ICollection<Gadget> Gadgets { get; set; } = [];

    public ICollection<Event> Events { get; set; } = [];
}
