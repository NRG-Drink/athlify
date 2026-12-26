namespace Athlify.Api.Domain.Tags;

/// <summary>How many visible records carry a tag.</summary>
public sealed record TagUsage(int ActivityCount, int BicycleCount, int GadgetCount, int EventCount);
