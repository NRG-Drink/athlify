using Athlify.Model.Bikes;
using Athlify.Model.Common;
using Athlify.Model.Gadgets;

namespace Athlify.Api.Domain.Common;

/// <summary>Identifies a piece of equipment across both tables, whose ids can be equal.</summary>
public readonly record struct EquipmentKey(EquipmentKind Kind, int Id)
{
    public static EquipmentKey Of(Equipment equipment)
        => new(equipment is Gadget ? EquipmentKind.Gadget : EquipmentKind.Bike, equipment.Id);
}
