using Athlify.Model.Bikes;
using Athlify.Model.Common;
using Athlify.Model.Gadgets;
using Athlify.Model.Tags;

namespace Athlify.Model.Events;

/// <summary>
/// A personal, dated record such as a crash, an injury or a goal. Events are not linked to activities; the
/// Dashboard timeline relates them by date. An Event may concern one piece of equipment, a bicycle or a gadget.
/// </summary>
public class Event : Entity, IOwned
{
    public const int MaxNameLength = 100;
    public const int MaxDescriptionLength = 2000;

    public int UserId { get; set; }

    public string Name { get; set; } = string.Empty;
    public int? TypeId { get; set; }
    public EventType? Type { get; set; }
    public string? Description { get; set; }
    public DateOnly StartDate { get; set; }

    /// <summary>Empty for a single-day Event.</summary>
    public DateOnly? EndDate { get; set; }

    /// <summary>The bicycle the Event concerns; at most one of <see cref="BikeId"/> and <see cref="GadgetId"/> is set.</summary>
    public int? BikeId { get; set; }

    public Bike? Bike { get; set; }

    /// <summary>The gadget the Event concerns; cleared when the gadget is deleted.</summary>
    public int? GadgetId { get; set; }

    public Gadget? Gadget { get; set; }

    public ICollection<Tag> Tags { get; set; } = [];
}
