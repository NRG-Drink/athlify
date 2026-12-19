namespace Athlify.Api.Domain.Equipment;

/// <summary>The GraphQL interface of bicycles and gadgets: what every piece of equipment has.</summary>
[InterfaceType<Athlify.Model.Common.Equipment>]
public static partial class EquipmentInterfaceType
{
    static partial void Configure(IInterfaceTypeDescriptor<Athlify.Model.Common.Equipment> descriptor)
    {
        descriptor.Ignore(x => x.UserId);
        descriptor.Field("totalDistance").Type<NonNullType<FloatType>>();
        descriptor.Field("totalTime").Type<NonNullType<IntType>>();
    }
}
