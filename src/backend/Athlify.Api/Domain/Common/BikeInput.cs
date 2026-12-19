using Athlify.Model.Bikes;
using Athlify.Model.Gadgets;

namespace Athlify.Api.Domain.Common;

/// <summary>
/// Client input for a <see cref="Bike"/>. <c>tagIds</c> and <c>gadgetIds</c> are complete sets; the link
/// between gadgets and bicycles is edited from either side.
/// </summary>
public record BikeInput : EquipmentInput
{
    [ID<Gadget>]
    public IReadOnlyList<int> GadgetIds { get; set; } = [];
}
