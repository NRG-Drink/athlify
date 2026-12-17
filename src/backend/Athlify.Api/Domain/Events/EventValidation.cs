using Athlify.Api.Domain.Common;
using Athlify.Model.Events;

namespace Athlify.Api.Domain.Events;

/// <summary>Server-side validation of <see cref="EventInput"/>.</summary>
public sealed class EventValidation
{
    public void ThrowIfInvalid(EventInput input)
    {
        var errors = new ValidationErrors();
        errors.Text(input.Name, "Name", Event.MaxNameLength, required: true);
        errors.Text(input.Description, "Description", Event.MaxDescriptionLength, required: false);
        errors.AddIf(input.EndDate < input.StartDate, "The end date must not be before the start date.");
        errors.AddIf(input.BikeId is not null && input.GadgetId is not null, "An Event can be linked to one piece of equipment only.");
        errors.ThrowIfAny();
    }
}
