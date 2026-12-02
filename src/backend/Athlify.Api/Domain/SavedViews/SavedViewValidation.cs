using System.Text;
using System.Text.Json;
using Athlify.Api.Domain.Common;

namespace Athlify.Api.Domain.SavedViews;

/// <summary>Server-side validation of <see cref="SavedViewInput"/>; the payload itself stays opaque.</summary>
public sealed class SavedViewValidation
{
    public const int MaxNameLength = 80;

    /// <summary>The largest payload in UTF-8 bytes.</summary>
    public const int MaxDataBytes = 32 * 1024;

    /// <summary>How many views a user may keep per scope.</summary>
    public const int MaxViewsPerScope = 100;

    /// <summary>Rule of a payload that is not a JSON object.</summary>
    public const string NotObjectRule = "NOT_OBJECT";

    /// <summary>Rule of a payload above <see cref="MaxDataBytes"/>; the limit is sent as <c>maxBytes</c>.</summary>
    public const string TooLargeRule = "TOO_LARGE";

    /// <summary>Rule of a version below 1.</summary>
    public const string VersionNotPositiveRule = "VERSION_NOT_POSITIVE";

    /// <summary>Rule of a new view in a scope that already holds <see cref="MaxViewsPerScope"/> views.</summary>
    public const string LimitReachedRule = "LIMIT_REACHED";

    public void ThrowIfInvalid(SavedViewInput input)
    {
        var errors = new ValidationErrors();
        errors.Text(input.Name, "name", MaxNameLength, required: true);
        errors.AddIf(input.Version < 1, "Version must be at least 1.", "version", VersionNotPositiveRule);
        if (input.Data.ValueKind != JsonValueKind.Object)
        {
            errors.Add("Data must be a JSON object.", "data", NotObjectRule);
        }
        else if (Encoding.UTF8.GetByteCount(input.Data.GetRawText()) > MaxDataBytes)
        {
            errors.Add($"Data must not be larger than {MaxDataBytes} bytes.", "data", TooLargeRule, ("maxBytes", MaxDataBytes));
        }

        errors.ThrowIfAny();
    }

    public void ThrowLimitReached()
    {
        var errors = new ValidationErrors();
        errors.Add($"At most {MaxViewsPerScope} views can be saved per page.", "name", LimitReachedRule,
            ("maxCount", MaxViewsPerScope));
        errors.ThrowIfAny();
    }
}
