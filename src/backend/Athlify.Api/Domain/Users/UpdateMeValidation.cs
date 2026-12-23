using Athlify.Api.Domain.Auth;
using Athlify.Api.Domain.Common;

namespace Athlify.Api.Domain.Users;

public sealed class UpdateMeValidation(PasswordPolicy passwordPolicy)
{
    public const int MaxNameLength = 100;

    /// <summary>The keys of the measurements the Body stats chart can draw.</summary>
    public static readonly IReadOnlyList<string> BodyStatsChartMetricKeys =
        ["weight", "bodyFatPercentage", "musclePercentage", "waterPercentage", "boneMass"];

    public void ThrowIfInvalid(UpdateMeInput input)
    {
        var errors = new ValidationErrors();
        if (input.FirstName is not null)
        {
            errors.Text(input.FirstName, "firstName", MaxNameLength, required: true);
        }

        if (input.LastName is not null)
        {
            errors.Text(input.LastName, "lastName", MaxNameLength, required: true);
        }

        if (input.BodyStatsChartMetrics is { } metrics)
        {
            errors.AddIf(metrics.Count == 0, "At least one chart metric is required.", "bodyStatsChartMetrics", "REQUIRED");
            errors.AddIf(
                metrics.Any(metric => !BodyStatsChartMetricKeys.Contains(metric)) || metrics.Distinct().Count() != metrics.Count,
                "The chart metrics must be known and listed once.", "bodyStatsChartMetrics", "INVALID");
        }

        if (input.PasswordChange is { } change)
        {
            passwordPolicy.Check(errors, change.NewPassword, "newPassword");
        }

        errors.ThrowIfAny();
    }
}
