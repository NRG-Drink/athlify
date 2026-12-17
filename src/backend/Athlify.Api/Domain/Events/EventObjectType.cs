using Athlify.Api.Domain.Common;
using HotChocolate.Types.Relay;
using Athlify.Model.Bikes;
using Athlify.Model.Common;
using Athlify.Model.Events;
using Athlify.Model.Gadgets;

namespace Athlify.Api.Domain.Events;

/// <summary>The GraphQL shape of <see cref="Event"/>: a Relay node without the internal fields.</summary>
[ObjectType<Event>]
public static partial class EventObjectType
{
    static partial void Configure(IObjectTypeDescriptor<Event> descriptor)
    {
        descriptor.ImplementsNode()
            .IdField(x => x.Id)
            .ResolveNodeWith(typeof(EventNode).GetMethod(nameof(EventNode.GetAsync))!);
        descriptor.Ignore(x => x.UserId);
        descriptor.Ignore(x => x.TypeId);
        descriptor.Ignore(x => x.BikeId);
        descriptor.Ignore(x => x.GadgetId);
        descriptor.Ignore(x => x.Bike);
        descriptor.Ignore(x => x.Gadget);
    }

    /// <summary>The bicycle or gadget the Event concerns; empty for an Event without equipment.</summary>
    public static async Task<Equipment?> GetEquipmentAsync(
        [Parent(requires: nameof(Event.BikeId) + "," + nameof(Event.GadgetId))] Event @event,
        EventEquipmentDataLoader equipment,
        CancellationToken cancellationToken)
    {
        if (@event.BikeId is { } bikeId)
        {
            return await equipment.LoadAsync(new EquipmentKey(EquipmentKind.Bike, bikeId), cancellationToken);
        }

        return @event.GadgetId is { } gadgetId
            ? await equipment.LoadAsync(new EquipmentKey(EquipmentKind.Gadget, gadgetId), cancellationToken)
            : null;
    }
}
