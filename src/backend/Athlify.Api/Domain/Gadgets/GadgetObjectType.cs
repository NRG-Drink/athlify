using Athlify.Api.Domain.Equipment;
using Athlify.Api.Domain.Images;
using Athlify.Model.Gadgets;

namespace Athlify.Api.Domain.Gadgets;

/// <summary>The GraphQL shape of <see cref="Gadget"/>: a Relay node without the internal fields.</summary>
[ObjectType<Gadget>]
public static partial class GadgetObjectType
{
    static partial void Configure(IObjectTypeDescriptor<Gadget> descriptor)
    {
        descriptor.ImplementsNode()
            .IdField(x => x.Id)
            .ResolveNodeWith(typeof(GadgetNode).GetMethod(nameof(GadgetNode.GetAsync))!);
        descriptor.Ignore(x => x.UserId);
        descriptor.Ignore(x => x.Activities);
        descriptor.Ignore(x => x.Events);
    }

    public static async Task<double> GetTotalDistanceAsync(
        [Parent(requires: nameof(Gadget.Id))] Gadget gadget,
        EquipmentTotalsDataLoader totals,
        CancellationToken cancellationToken)
        => (await totals.LoadRequiredAsync(EquipmentKey.Of(gadget), cancellationToken)).Distance;

    public static async Task<int> GetTotalTimeAsync(
        [Parent(requires: nameof(Gadget.Id))] Gadget gadget,
        EquipmentTotalsDataLoader totals,
        CancellationToken cancellationToken)
        => (int)Math.Min((await totals.LoadRequiredAsync(EquipmentKey.Of(gadget), cancellationToken)).Time, int.MaxValue);

    public static Task<Guid?> GetPhotoIdAsync(
        [Parent(requires: nameof(Gadget.Id))] Gadget gadget,
        PhotoIdDataLoader photos,
        CancellationToken cancellationToken)
        => photos.LoadAsync(new ImageOwner(ImageOwnerKind.Gadget, gadget.Id), cancellationToken);
}
