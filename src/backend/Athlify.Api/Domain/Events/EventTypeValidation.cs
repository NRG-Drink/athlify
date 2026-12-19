using Athlify.Api.Domain.Common;
using Athlify.Model.Common;

namespace Athlify.Api.Domain.Events;

/// <summary>Validates <see cref="EventTypeInput"/>.</summary>
public sealed class EventTypeValidation
{
    public void ThrowIfInvalid(EventTypeInput input)
    {
        var errors = new ValidationErrors();
        errors.Text(input.Name, "name", UserListEntry.MaxNameLength, required: true);
        errors.ThrowIfAny();
    }
}
