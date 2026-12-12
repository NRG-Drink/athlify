using Athlify.Api.Domain.Common;
using HotChocolate.Types.Relay;
using Athlify.Model.Bikes;

namespace Athlify.Api.Domain.Bikes;

/// <summary>The GraphQL shape of <see cref="Bike"/>: a Relay node without the internal fields.</summary>
[ObjectType<Bike>]
public static partial class BikeObjectType
{
    static partial void Configure(IObjectTypeDescriptor<Bike> descriptor)
    {
        descriptor.ImplementsNode()
            .IdField(x => x.Id)
            .ResolveNodeWith(typeof(BikeNode).GetMethod(nameof(BikeNode.GetAsync))!);
        descriptor.Ignore(x => x.UserId);
        descriptor.Ignore(x => x.Activities);
        descriptor.Ignore(x => x.Events);
    }

    public static Task<double> GetTotalDistanceAsync(
        [Parent(requires: nameof(Bike.Id))] Bike bike,
        EquipmentDistanceDataLoader distances,
        CancellationToken cancellationToken) =>
        distances.LoadRequiredAsync(EquipmentKey.Of(bike), cancellationToken);

    public static Task<bool> GetHasPhotoAsync(
        [Parent(requires: nameof(Bike.Id))] Bike bike,
        BikePhotoPresenceDataLoader photos,
        CancellationToken cancellationToken) =>
        photos.LoadRequiredAsync(bike.Id, cancellationToken);
}
