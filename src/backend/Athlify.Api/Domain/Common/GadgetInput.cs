using Athlify.Model.Bikes;
using Athlify.Model.Gadgets;

namespace Athlify.Api.Domain.Common;

/// <summary>Client input for a <see cref="Gadget"/>. <c>tagIds</c> and <c>bikeIds</c> are complete sets.</summary>
public record GadgetInput : EquipmentInput
{
    [ID<Bike>]
    public IReadOnlyList<int> BikeIds { get; set; } = [];
}
