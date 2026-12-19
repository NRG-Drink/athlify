namespace Athlify.Api.Domain.Activities;

/// <summary>Activity values counted for equipment totals (UTC date, kilometers, seconds).</summary>
public sealed record ActivityUsage(DateTime Date, double Distance, int Time, int? BikeId, IReadOnlyList<int> GadgetIds);
