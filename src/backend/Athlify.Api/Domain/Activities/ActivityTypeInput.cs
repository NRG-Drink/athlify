using Athlify.Model.Activities;
using Athlify.Model.Tags;

namespace Athlify.Api.Domain.Activities;

/// <summary>Client input for an <see cref="ActivityType"/>.</summary>
public sealed record ActivityTypeInput
{
    public string Name { get; set; } = string.Empty;
    public TagColor? Color { get; set; }
}
