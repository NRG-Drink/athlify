using Athlify.Model.Tags;
using Athlify.Api.Domain.Common;
using Athlify.Model.Common;
using Athlify.Model.Events;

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

/// <summary>Client input for an <see cref="EventType"/>.</summary>
public record EventTypeInput
{
    public string Name { get; set; } = string.Empty;
    public TagColor? Color { get; set; }
}
