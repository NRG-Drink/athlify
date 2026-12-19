using Athlify.Api.Domain.Common;
using Athlify.Model.Bikes;

namespace Athlify.Api.Domain.Maintenance;

/// <summary>Server-side validation of <see cref="MaintenanceCycleInput"/>.</summary>
public sealed class MaintenanceCycleValidation
{
    /// <summary>Rule of a cycle without a parent or with both a bicycle and a gadget; reported on <c>bikeId</c>.</summary>
    public const string ExactlyOneParentRule = "EXACTLY_ONE_PARENT";

    /// <summary>Rule of a cycle without any interval; reported on <c>intervalDistance</c>.</summary>
    public const string IntervalRequiredRule = "INTERVAL_REQUIRED";

    /// <summary>Rule of an interval of 0 or less.</summary>
    public const string IntervalNotPositiveRule = "INTERVAL_NOT_POSITIVE";

    /// <summary>Rule of a last service date more than <see cref="UtcDateTime.FutureToleranceDays"/> after today (UTC).</summary>
    public const string DateInFutureRule = "DATE_IN_FUTURE";

    /// <summary>Rule of a list filtered to a bicycle and a gadget at once; reported on <c>gadget</c>.</summary>
    public const string AtMostOneParentRule = "AT_MOST_ONE_PARENT";

    public void ThrowIfBothParents(int? bikeId, int? gadgetId)
    {
        var errors = new ValidationErrors();
        errors.AddIf(bikeId is not null && gadgetId is not null,
            "Filter by a bicycle or by a gadget, not both.", "gadget", AtMostOneParentRule);
        errors.ThrowIfAny();
    }

    public void ThrowIfInvalid(MaintenanceCycleInput input, DateOnly today)
    {
        var errors = new ValidationErrors();
        errors.AddIf(input.LastServiceDate > today.AddDays(UtcDateTimeExtensions.FutureToleranceDays),
            "The last service date must not be in the future.", "lastServiceDate", DateInFutureRule);
        errors.AddIf((input.BikeId is null) == (input.GadgetId is null),
            "A maintenance cycle belongs to exactly one bicycle or one gadget.", "bikeId", ExactlyOneParentRule);
        errors.Text(input.Name, "name", MaintenanceCycle.MaxNameLength, required: true);
        errors.Text(input.Description, "description", MaintenanceCycle.MaxDescriptionLength, required: false);
        errors.AddIf(input.IntervalDistance is null && input.IntervalDays is null,
            "Set an interval in kilometers or in days.", "intervalDistance", IntervalRequiredRule);
        errors.AddIf(input.IntervalDistance <= 0,
            "The distance interval must be greater than 0.", "intervalDistance", IntervalNotPositiveRule);
        errors.AddIf(input.IntervalDays <= 0,
            "The day interval must be greater than 0.", "intervalDays", IntervalNotPositiveRule);
        errors.ThrowIfAny();
    }
}
