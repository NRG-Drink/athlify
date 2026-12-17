using Athlify.Api.Domain.Common;
using HotChocolate.Types.Relay;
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

    public static Task<double> GetTotalDistanceAsync(
        [Parent(requires: nameof(Gadget.Id))] Gadget gadget,
        EquipmentDistanceDataLoader distances,
        CancellationToken cancellationToken) =>
        distances.LoadRequiredAsync(EquipmentKey.Of(gadget), cancellationToken);

    public static Task<bool> GetHasPhotoAsync(
        [Parent(requires: nameof(Gadget.Id))] Gadget gadget,
        GadgetPhotoPresenceDataLoader photos,
        CancellationToken cancellationToken) =>
        photos.LoadRequiredAsync(gadget.Id, cancellationToken);
}
