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

    /// <summary>Rule of a name that another view of the same scope already uses.</summary>
    public const string NameTakenRule = "NAME_TAKEN";

    public void ThrowIfInvalid(SavedViewInput input)
    {
        var errors = new ValidationErrors();
        AddNameErrors(errors, input.Name);
        AddDataErrors(errors, input.Version, input.Data);
        errors.ThrowIfAny();
    }

    public void ThrowIfInvalid(SavedViewUpdateInput input)
    {
        var errors = new ValidationErrors();
        if (input.Name is not null)
        {
            AddNameErrors(errors, input.Name);
        }

        AddDataErrors(errors, input.Version, input.Data);
        errors.ThrowIfAny();
    }

    public void ThrowNameTaken()
    {
        var errors = new ValidationErrors();
        errors.Add("A view with this name already exists.", "name", NameTakenRule);
        errors.ThrowIfAny();
    }

    private static void AddNameErrors(ValidationErrors errors, string name) =>
        errors.Text(name, "name", MaxNameLength, required: true);

    private static void AddDataErrors(ValidationErrors errors, int version, JsonElement data)
    {
        errors.AddIf(version < 1, "Version must be at least 1.", "version", VersionNotPositiveRule);
        if (data.ValueKind != JsonValueKind.Object)
        {
            errors.Add("Data must be a JSON object.", "data", NotObjectRule);
        }
        else if (Encoding.UTF8.GetByteCount(data.GetRawText()) > MaxDataBytes)
        {
            errors.Add($"Data must not be larger than {MaxDataBytes} bytes.", "data", TooLargeRule, ("maxBytes", MaxDataBytes));
        }
    }

    public void ThrowLimitReached()
    {
        var errors = new ValidationErrors();
        errors.Add($"At most {MaxViewsPerScope} views can be saved per page.", "name", LimitReachedRule,
            ("maxCount", MaxViewsPerScope));
        errors.ThrowIfAny();
    }
}
