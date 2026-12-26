using Athlify.Api.Domain.Common;
using Athlify.Model.Common;

namespace Athlify.Api.Domain.Activities;

/// <summary>Validates <see cref="ActivityTypeInput"/>.</summary>
public sealed class ActivityTypeValidation
{
    public void ThrowIfInvalid(ActivityTypeInput input)
    {
        var errors = new ValidationErrors();
        errors.Text(input.Name, "name", UserListEntry.MaxNameLength, required: true);
        errors.ThrowIfAny();
    }
}
