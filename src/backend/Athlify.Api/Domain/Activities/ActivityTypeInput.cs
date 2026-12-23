using Athlify.Model.Activities;

namespace Athlify.Api.Domain.Activities;

/// <summary>Client input for an <see cref="ActivityType"/>.</summary>
public sealed record ActivityTypeInput
{
    public string Name { get; set; } = string.Empty;
}
