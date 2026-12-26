using Athlify.Api.Domain.Common;
using Athlify.Model.Common;

namespace Athlify.Api.Domain.Tags;

/// <summary>Validates <see cref="TagInput"/>.</summary>
public sealed class TagValidation
{
    public void ThrowIfInvalid(TagInput input)
    {
        var errors = new ValidationErrors();
        errors.Text(input.Name, "name", UserListEntry.MaxNameLength, required: true);
        errors.ThrowIfAny();
    }
}
