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

    public static async Task<double> GetTotalDistanceAsync(
        [Parent(requires: nameof(Bike.Id))] Bike bike,
        EquipmentTotalsDataLoader totals,
        CancellationToken cancellationToken)
        => (await totals.LoadRequiredAsync(EquipmentKey.Of(bike), cancellationToken)).Distance;

    /// <summary>The moving time of the linked activities in seconds.</summary>
    public static async Task<int> GetTotalTimeAsync(
        [Parent(requires: nameof(Bike.Id))] Bike bike,
        EquipmentTotalsDataLoader totals,
        CancellationToken cancellationToken)
        => (int)Math.Min((await totals.LoadRequiredAsync(EquipmentKey.Of(bike), cancellationToken)).Time, int.MaxValue);

    public static Task<bool> GetHasPhotoAsync(
        [Parent(requires: nameof(Bike.Id))] Bike bike,
        BikePhotoPresenceDataLoader photos,
        CancellationToken cancellationToken) =>
        photos.LoadRequiredAsync(bike.Id, cancellationToken);
}
