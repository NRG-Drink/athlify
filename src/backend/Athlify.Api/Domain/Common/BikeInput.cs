using Athlify.Model.Bikes;
using Athlify.Model.Gadgets;

namespace Athlify.Api.Domain.Common;

/// <summary>Client input for a <see cref="Bike"/>; tag and gadget ids are complete sets.</summary>
public record BikeInput : EquipmentInput
{
    [ID<Gadget>]
    public IReadOnlyList<int> GadgetIds { get; set; } = [];
}
