using Athlify.Model.Events;
using HotChocolate.Types.Relay;

namespace Athlify.Api.Domain.Events;

/// <summary>The GraphQL shape of <see cref="EventType"/>: a Relay node without the internal fields.</summary>
[ObjectType<EventType>]
public static partial class EventTypeObjectType
{
    static partial void Configure(IObjectTypeDescriptor<EventType> descriptor)
    {
        descriptor.ImplementsNode()
            .IdField(x => x.Id)
            .ResolveNodeWith(typeof(EventTypeNode).GetMethod(nameof(EventTypeNode.GetAsync))!);
        descriptor.Ignore(x => x.UserId);
        descriptor.Ignore(x => x.NormalizedName);
        descriptor.Ignore(x => x.SystemKey);
        descriptor.Ignore(x => x.Events);
    }

    /// <summary>How many Events have this type.</summary>
    public static async Task<int> GetEventCountAsync(
        [Parent(requires: nameof(EventType.Id))] EventType type,
        EventCountByTypeDataLoader counts,
        CancellationToken cancellationToken)
        => await counts.LoadRequiredAsync(type.Id, cancellationToken);
}
