using Athlify.Api.Domain.Activities;
using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.Events;
using Athlify.Api.Domain.Gadgets;
using Athlify.Api.Domain.Bikes;

namespace Athlify.Api.Domain.Tags;

/// <summary>A label defined per user and shared by activities, bicycles, gadgets and Events.</summary>
public class Tag : UserListEntry
{
    /// <summary>The colour the user chose; empty for an automatic one.</summary>
    public TagColor? Color { get; set; }

    // Inverse sides of the n:m links; used to count and remove the links of a tag.
    public ICollection<Activity> Activities { get; set; } = [];

    public ICollection<Bike> Bikes { get; set; } = [];

    public ICollection<Gadget> Gadgets { get; set; } = [];

    public ICollection<Event> Events { get; set; } = [];
}

/// <summary>Client input for a <see cref="Tag"/>.</summary>
public record TagInput
{
    public string Name { get; set; } = string.Empty;
    public TagColor? Color { get; set; }
}

/// <summary>How many visible records carry a tag.</summary>
public sealed record TagUsage(int ActivityCount, int BicycleCount, int GadgetCount, int EventCount);
