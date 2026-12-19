using Athlify.Api.Domain.Common;
using Athlify.Model.Common;

namespace Athlify.Api.Domain.Tags;

/// <summary>Server-side validation of <see cref="TagInput"/>; uniqueness per user is checked against the database.</summary>
public sealed class TagValidation
{
    public void ThrowIfInvalid(TagInput input)
    {
        var errors = new ValidationErrors();
        errors.Text(input.Name, "name", UserListEntry.MaxNameLength, required: true);
        errors.ThrowIfAny();
    }
}
