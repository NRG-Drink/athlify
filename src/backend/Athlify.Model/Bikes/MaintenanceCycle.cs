using Athlify.Model.Common;
using Athlify.Model.Gadgets;

namespace Athlify.Model.Bikes;

/// <summary>A maintenance schedule of exactly one bicycle or one gadget.</summary>
public sealed class MaintenanceCycle : Entity, IOwned
{
    public const int MaxNameLength = 100;
    public const int MaxDescriptionLength = 2000;

    /// <summary>The owner of the bicycle or gadget; stored so the owner filter works like everywhere else.</summary>
    public int UserId { get; set; }

    public int? BikeId { get; set; }

    public Bike? Bike { get; set; }

    public int? GadgetId { get; set; }

    public Gadget? Gadget { get; set; }

    public string Name { get; set; } = string.Empty;

    /// <summary>Kilometers between two services.</summary>
    public double? IntervalDistance { get; set; }

    /// <summary>Days between two services.</summary>
    public int? IntervalDays { get; set; }

    public DateOnly? LastServiceDate { get; set; }
    public string? Description { get; set; }
}
