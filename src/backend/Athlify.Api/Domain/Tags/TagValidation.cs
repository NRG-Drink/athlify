using Athlify.Api.Domain.Common;
using Athlify.Model.Common;
using Athlify.Model.Tags;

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

/// <summary>Client input for a <see cref="Tag"/>.</summary>
public record TagInput
{
    public string Name { get; set; } = string.Empty;
    public TagColor? Color { get; set; }
}

/// <summary>How many visible records carry a tag.</summary>
public sealed record TagUsage(int ActivityCount, int BicycleCount, int GadgetCount, int EventCount);
