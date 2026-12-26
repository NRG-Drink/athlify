namespace Athlify.Api.Domain.Equipment;

/// <summary>Client input shared by bicycles and gadgets; <c>tagIds</c> is the complete set of tags.</summary>
public record EquipmentInput
{
    public string Brand { get; set; } = string.Empty;
    public string Model { get; set; } = string.Empty;
    public string? Nickname { get; set; }
    public DateOnly? PurchaseDate { get; set; }
    public string? Description { get; set; }
    public DateOnly? DeactivationDate { get; set; }
    public decimal? Price { get; set; }

    [ID<Tag>]
    public IReadOnlyList<int> TagIds { get; set; } = [];
}
