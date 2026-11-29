using Athlify.Api.Domain.Common;

namespace Athlify.Api.Domain.Vehicles;

/// <summary>Server-side validation of <see cref="MaintenanceCycleInput"/>.</summary>
public sealed class MaintenanceCycleValidation
{
    public const int MaxNameLength = 100;
    public const int MaxDescriptionLength = 2000;

    /// <summary>Rule of a cycle without a parent or with both a bicycle and a gadget; reported on <c>vehicleId</c>.</summary>
    public const string ExactlyOneParentRule = "EXACTLY_ONE_PARENT";

    /// <summary>Rule of a cycle without any interval; reported on <c>intervalDistance</c>.</summary>
    public const string IntervalRequiredRule = "INTERVAL_REQUIRED";

    /// <summary>Rule of an interval of 0 or less.</summary>
    public const string IntervalNotPositiveRule = "INTERVAL_NOT_POSITIVE";

    /// <summary>Rule of a last service date more than <see cref="UtcDateTime.FutureToleranceDays"/> after today (UTC).</summary>
    public const string DateInFutureRule = "DATE_IN_FUTURE";

    public void ThrowIfInvalid(MaintenanceCycleInput input, DateOnly today)
    {
        var errors = new ValidationErrors();
        errors.AddIf(input.LastServiceDate > today.AddDays(UtcDateTime.FutureToleranceDays),
            "The last service date must not be in the future.", "lastServiceDate", DateInFutureRule);
        errors.AddIf((input.VehicleId is null) == (input.GadgetId is null),
            "A maintenance cycle belongs to exactly one bicycle or one gadget.", "vehicleId", ExactlyOneParentRule);
        errors.Text(input.Name, "name", MaxNameLength, required: true);
        errors.Text(input.Description, "description", MaxDescriptionLength, required: false);
        errors.AddIf(input.IntervalDistance is null && input.IntervalDays is null,
            "Set an interval in kilometers or in days.", "intervalDistance", IntervalRequiredRule);
        errors.AddIf(input.IntervalDistance <= 0,
            "The distance interval must be greater than 0.", "intervalDistance", IntervalNotPositiveRule);
        errors.AddIf(input.IntervalDays <= 0,
            "The day interval must be greater than 0.", "intervalDays", IntervalNotPositiveRule);
        errors.ThrowIfAny();
    }
}
