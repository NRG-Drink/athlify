using Athlify.Model.Bikes;
using Athlify.Api.Domain.Tags;
using HotChocolate.Types.Relay;
using Athlify.Model.Common;
using Athlify.Model.Gadgets;
using Athlify.Model.Tags;

namespace Athlify.Api.Domain.Common;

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

/// <summary>Server-side validation of <see cref="EquipmentInput"/>.</summary>
public sealed class EquipmentValidation
{
    /// <summary>Largest price that fits <see cref="PricePrecision"/> and <see cref="PriceScale"/> (99,999,999.99).</summary>
    public static readonly decimal MaxPrice =
        (decimal)(Math.Pow(10, Equipment.PricePrecision) - 1) / (decimal)Math.Pow(10, Equipment.PriceScale);

    /// <summary>Rule of a price below 0.</summary>
    public const string PriceNegativeRule = "PRICE_NEGATIVE";

    /// <summary>Rule of a price above <see cref="MaxPrice"/>.</summary>
    public const string PriceTooLargeRule = "PRICE_TOO_LARGE";

    /// <summary>Rule of a deactivation date before the purchase date.</summary>
    public const string DeactivationBeforePurchaseRule = "DEACTIVATION_BEFORE_PURCHASE";

    public void ThrowIfInvalid(EquipmentInput input)
    {
        var errors = new ValidationErrors();
        errors.Text(input.Brand, "brand", Equipment.MaxNameLength, required: true);
        errors.Text(input.Model, "model", Equipment.MaxNameLength, required: true);
        errors.Text(input.Nickname, "nickname", Equipment.MaxNameLength, required: false);
        errors.Text(input.Description, "description", Equipment.MaxDescriptionLength, required: false);
        errors.AddIf(input.Price < 0, "Price must not be negative.", "price", PriceNegativeRule);
        errors.AddIf(input.Price > MaxPrice, "Price is larger than the database can store.", "price", PriceTooLargeRule);
        errors.AddIf(
            input.PurchaseDate is not null && input.DeactivationDate is not null
                && input.DeactivationDate < input.PurchaseDate,
            "The deactivation date must not be before the purchase date.",
            "deactivationDate",
            DeactivationBeforePurchaseRule);
        errors.ThrowIfAny();
    }

    public void Apply(Equipment target, EquipmentInput input)
    {
        target.Brand = input.Brand.Trim();
        target.Model = input.Model.Trim();
        target.Nickname = Text.OrNull(input.Nickname);
        target.PurchaseDate = input.PurchaseDate;
        target.Description = Text.OrNull(input.Description);
        target.DeactivationDate = input.DeactivationDate;
        target.Price = input.Price;
    }
}

/// <summary>
/// Client input for a <see cref="Bike"/>. <c>tagIds</c> and <c>gadgetIds</c> are complete sets; the link
/// between gadgets and bicycles is edited from either side.
/// </summary>
public record BikeInput : EquipmentInput
{
    [ID<Gadget>]
    public IReadOnlyList<int> GadgetIds { get; set; } = [];
}

/// <summary>Client input for a <see cref="Gadget"/>. <c>tagIds</c> and <c>bikeIds</c> are complete sets.</summary>
public record GadgetInput : EquipmentInput
{
    [ID<Bike>]
    public IReadOnlyList<int> BikeIds { get; set; } = [];
}
