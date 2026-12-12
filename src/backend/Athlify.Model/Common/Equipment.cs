using Athlify.Model.Tags;
using Athlify.Model.Bikes;

namespace Athlify.Model.Common;

/// <summary>
/// What a bicycle and a gadget have in common. It is not an entity of its own: each subclass keeps its own
/// table, so there is no shared table and no inheritance mapping.
/// </summary>
public abstract class Equipment : Entity, IOwned
{
    public const int MaxNameLength = 100;
    public const int MaxDescriptionLength = 2000;
    /// <summary>Total digits of a stored price (database precision).</summary>
    public const int PricePrecision = 10;
    /// <summary>Decimal places of a stored price (database scale); more decimals are rounded to cents.</summary>
    public const int PriceScale = 2;

    public int UserId { get; set; }

    public string Brand { get; set; } = string.Empty;
    public string Model { get; set; } = string.Empty;
    public string? Nickname { get; set; }
    public DateOnly? PurchaseDate { get; set; }
    public string? Description { get; set; }
    public DateOnly? DeactivationDate { get; set; }
    public decimal? Price { get; set; }
    public Source Source { get; set; } = Source.Manual;

    public ICollection<Tag> Tags { get; set; } = [];

    public ICollection<MaintenanceCycle> MaintenanceCycles { get; set; } = [];
}
