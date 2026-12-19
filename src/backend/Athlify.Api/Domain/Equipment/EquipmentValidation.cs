using Athlify.Api.Domain.Common;

namespace Athlify.Api.Domain.Equipment;

/// <summary>Server-side validation of <see cref="EquipmentInput"/>.</summary>
public sealed class EquipmentValidation
{
    /// <summary>Largest price that fits the column (99,999,999.99).</summary>
    public static readonly decimal MaxPrice =
        (decimal)(Math.Pow(10, Athlify.Model.Common.Equipment.PricePrecision) - 1) / (decimal)Math.Pow(10, Athlify.Model.Common.Equipment.PriceScale);

    /// <summary>Rule of a price below 0.</summary>
    public const string PriceNegativeRule = "PRICE_NEGATIVE";

    /// <summary>Rule of a price above <see cref="MaxPrice"/>.</summary>
    public const string PriceTooLargeRule = "PRICE_TOO_LARGE";

    /// <summary>Rule of a deactivation date before the purchase date.</summary>
    public const string DeactivationBeforePurchaseRule = "DEACTIVATION_BEFORE_PURCHASE";

    public void ThrowIfInvalid(EquipmentInput input)
    {
        var errors = new ValidationErrors();
        errors.Text(input.Brand, "brand", Athlify.Model.Common.Equipment.MaxNameLength, required: true);
        errors.Text(input.Model, "model", Athlify.Model.Common.Equipment.MaxNameLength, required: true);
        errors.Text(input.Nickname, "nickname", Athlify.Model.Common.Equipment.MaxNameLength, required: false);
        errors.Text(input.Description, "description", Athlify.Model.Common.Equipment.MaxDescriptionLength, required: false);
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

    public void Apply(Athlify.Model.Common.Equipment target, EquipmentInput input)
    {
        target.Brand = input.Brand.Trim();
        target.Model = input.Model.Trim();
        target.Nickname = input.Nickname.TrimToNull();
        target.PurchaseDate = input.PurchaseDate;
        target.Description = input.Description.TrimToNull();
        target.DeactivationDate = input.DeactivationDate;
        target.Price = input.Price;
    }
}
