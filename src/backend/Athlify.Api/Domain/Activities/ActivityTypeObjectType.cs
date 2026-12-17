using HotChocolate.Types.Relay;
using Athlify.Model.Activities;

namespace Athlify.Api.Domain.Activities;

/// <summary>The GraphQL shape of <see cref="ActivityType"/>: a Relay node without the internal fields.</summary>
[ObjectType<ActivityType>]
public static partial class ActivityTypeObjectType
{
    static partial void Configure(IObjectTypeDescriptor<ActivityType> descriptor)
    {
        descriptor.ImplementsNode()
            .IdField(x => x.Id)
            .ResolveNodeWith(typeof(ActivityTypeNode).GetMethod(nameof(ActivityTypeNode.GetAsync))!);
        descriptor.Ignore(x => x.UserId);
        descriptor.Ignore(x => x.NormalizedName);
        descriptor.Ignore(x => x.SystemKey);
        descriptor.Ignore(x => x.Activities);
    }

    /// <summary>How many activities have this type.</summary>
    public static async Task<int> GetActivityCountAsync(
        [Parent(requires: nameof(ActivityType.Id))] ActivityType type,
        ActivityCountByTypeDataLoader counts,
        CancellationToken cancellationToken) =>
        await counts.LoadRequiredAsync(type.Id, cancellationToken);
}
