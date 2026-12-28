namespace Athlify.Api.Domain.Equipment;

/// <summary>Totals of the activities linked to each bicycle and gadget; equipment without any counts zero.</summary>
public sealed class EquipmentUsage(
    IReadOnlyDictionary<int, EquipmentTotals> bikes,
    IReadOnlyDictionary<int, EquipmentTotals> gadgets)
{
    public EquipmentTotals TotalsOfBike(int bikeId) => bikes.GetValueOrDefault(bikeId);

    public EquipmentTotals TotalsOfGadget(int gadgetId) => gadgets.GetValueOrDefault(gadgetId);
}
