using Athlify.Api.Domain.Common;
using Athlify.Model.Common;

namespace Athlify.Api.Domain.Events;

/// <summary>Server-side validation of <see cref="EventTypeInput"/>; uniqueness per user is checked against the database.</summary>
public sealed class EventTypeValidation
{
    public void ThrowIfInvalid(EventTypeInput input)
    {
        var errors = new ValidationErrors();
        errors.Text(input.Name, "name", UserListEntry.MaxNameLength, required: true);
        errors.ThrowIfAny();
    }
}
