namespace Athlify.Api.Domain.Equipment;

/// <summary>Kilometers of each bicycle and gadget since any of the loaded service starts.</summary>
public sealed class ServiceDistances(
    List<DateOnly> starts,
    ILookup<int, PeriodDistance> bikes,
    ILookup<int, PeriodDistance> gadgets)
{
    public double OfBike(int bikeId, DateOnly? since) => Since(bikes[bikeId], since);

    public double OfGadget(int gadgetId, DateOnly? since) => Since(gadgets[gadgetId], since);

    private double Since(IEnumerable<PeriodDistance> distances, DateOnly? start)
    {
        var first = start is { } day ? starts.BinarySearch(day) + 1 : 0;
        return distances.Where(d => d.Period >= first).Sum(d => d.Distance);
    }
}
