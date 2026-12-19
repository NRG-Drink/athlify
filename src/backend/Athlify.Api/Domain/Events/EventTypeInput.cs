using Athlify.Model.Events;
using Athlify.Model.Tags;

namespace Athlify.Api.Domain.Events;

/// <summary>Client input for an <see cref="EventType"/>.</summary>
public sealed record EventTypeInput
{
    public string Name { get; set; } = string.Empty;
    public TagColor? Color { get; set; }
}
