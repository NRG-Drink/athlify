using Athlify.Api.Domain.Equipment;
using Athlify.Model.Bikes;
using Athlify.Model.Gadgets;

namespace Athlify.Api.Domain.Gadgets;

/// <summary>Client input for a <see cref="Gadget"/>; tag and bike ids are complete sets.</summary>
public sealed record GadgetInput : EquipmentInput
{
    [ID<Bike>]
    public IReadOnlyList<int> BikeIds { get; set; } = [];
}
