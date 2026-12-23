using Athlify.Api.Domain.Equipment;
using Athlify.Model.Bikes;
using Athlify.Model.Gadgets;

namespace Athlify.Api.Domain.Bikes;

/// <summary>Client input for a <see cref="Bike"/>; tag and gadget ids are complete sets.</summary>
public sealed record BikeInput : EquipmentInput
{
    [ID<Gadget>]
    public IReadOnlyList<int> GadgetIds { get; set; } = [];
}
