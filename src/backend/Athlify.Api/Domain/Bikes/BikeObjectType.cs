using Athlify.Api.Domain.Equipment;
using Athlify.Api.Domain.Images;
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

    public static async Task<double> GetTotalDistanceAsync(
        [Parent(requires: nameof(Bike.Id))] Bike bike,
        EquipmentTotalsDataLoader totals,
        CancellationToken cancellationToken)
        => (await totals.LoadRequiredAsync(EquipmentKey.Of(bike), cancellationToken)).Distance;

    public static async Task<int> GetTotalTimeAsync(
        [Parent(requires: nameof(Bike.Id))] Bike bike,
        EquipmentTotalsDataLoader totals,
        CancellationToken cancellationToken)
        => (int)Math.Min((await totals.LoadRequiredAsync(EquipmentKey.Of(bike), cancellationToken)).Time, int.MaxValue);

    public static Task<Guid?> GetPhotoIdAsync(
        [Parent(requires: nameof(Bike.Id))] Bike bike,
        PhotoIdDataLoader photos,
        CancellationToken cancellationToken)
        => photos.LoadAsync(new ImageOwner(ImageOwnerKind.Bike, bike.Id), cancellationToken);
}
