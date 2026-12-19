namespace Athlify.Api.Domain.Common;

/// <summary>The fields of an active activity that count towards the totals of a bicycle or gadget.</summary>
/// <param name="Date">Start in UTC.</param>
/// <param name="Distance">Kilometers.</param>
/// <param name="Time">Moving time in seconds.</param>
public sealed record ActivityUsage(DateTime Date, double Distance, int Time, int? BikeId, IReadOnlyList<int> GadgetIds);
