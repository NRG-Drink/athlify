using Athlify.Model.Tags;

namespace Athlify.Api.Domain.Tags;

/// <summary>Client input for a <see cref="Tag"/>.</summary>
public record TagInput
{
    public string Name { get; set; } = string.Empty;
    public TagColor? Color { get; set; }
}
