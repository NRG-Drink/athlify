using Athlify.Api.Domain.Common;
using Athlify.Model.Activities;
using Athlify.Model.Common;

namespace Athlify.Api.Domain.Activities;

/// <summary>Server-side validation of <see cref="ActivityTypeInput"/>; uniqueness per user is checked against the database.</summary>
public sealed class ActivityTypeValidation
{
    public void ThrowIfInvalid(ActivityTypeInput input)
    {
        var errors = new ValidationErrors();
        errors.Text(input.Name, "name", UserListEntry.MaxNameLength, required: true);
        errors.ThrowIfAny();
    }
}

/// <summary>Client input for an <see cref="ActivityType"/>.</summary>
public record ActivityTypeInput
{
    public string Name { get; set; } = string.Empty;
}
