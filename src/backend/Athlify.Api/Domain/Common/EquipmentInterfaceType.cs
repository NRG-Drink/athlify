using Athlify.Model.Common;

namespace Athlify.Api.Domain.Common;

/// <summary>The GraphQL interface of bicycles and gadgets: what every piece of equipment has.</summary>
[InterfaceType<Equipment>]
public static partial class EquipmentInterfaceType
{
    static partial void Configure(IInterfaceTypeDescriptor<Equipment> descriptor)
    {
        descriptor.Ignore(x => x.UserId);
        descriptor.Field("totalDistance").Type<NonNullType<FloatType>>();
        descriptor.Field("totalTime").Type<NonNullType<IntType>>();
    }
}
