using Athlify.Api.Domain.Tags;
using HotChocolate.Types.Relay;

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
    public const int MaxNameLength = 100;
    public const int MaxDescriptionLength = 2000;

    /// <summary>Total digits of a stored price (database precision).</summary>
    public const int PricePrecision = 10;

    /// <summary>Decimal places of a stored price (database scale); more decimals are rounded to cents.</summary>
    public const int PriceScale = 2;

    /// <summary>Largest price that fits <see cref="PricePrecision"/> and <see cref="PriceScale"/> (99,999,999.99).</summary>
    public static readonly decimal MaxPrice =
        (decimal)(Math.Pow(10, PricePrecision) - 1) / (decimal)Math.Pow(10, PriceScale);

    /// <summary>Rule of a price below 0.</summary>
    public const string PriceNegativeRule = "PRICE_NEGATIVE";

    /// <summary>Rule of a price above <see cref="MaxPrice"/>.</summary>
    public const string PriceTooLargeRule = "PRICE_TOO_LARGE";

    /// <summary>Rule of a deactivation date before the purchase date.</summary>
    public const string DeactivationBeforePurchaseRule = "DEACTIVATION_BEFORE_PURCHASE";

    public void ThrowIfInvalid(EquipmentInput input)
    {
        var errors = new ValidationErrors();
        errors.Text(input.Brand, "brand", MaxNameLength, required: true);
        errors.Text(input.Model, "model", MaxNameLength, required: true);
        errors.Text(input.Nickname, "nickname", MaxNameLength, required: false);
        errors.Text(input.Description, "description", MaxDescriptionLength, required: false);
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
