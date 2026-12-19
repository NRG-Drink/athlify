using Athlify.Api.Domain.Common;
using Athlify.Model.Gadgets;
using HotChocolate.Types.Relay;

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

    /// <summary>The moving time of the linked activities in seconds.</summary>
    public static async Task<int> GetTotalTimeAsync(
        [Parent(requires: nameof(Gadget.Id))] Gadget gadget,
        EquipmentTotalsDataLoader totals,
        CancellationToken cancellationToken)
        => (int)Math.Min((await totals.LoadRequiredAsync(EquipmentKey.Of(gadget), cancellationToken)).Time, int.MaxValue);

    public static Task<bool> GetHasPhotoAsync(
        [Parent(requires: nameof(Gadget.Id))] Gadget gadget,
        GadgetPhotoPresenceDataLoader photos,
        CancellationToken cancellationToken)
        => photos.LoadRequiredAsync(gadget.Id, cancellationToken);
}
