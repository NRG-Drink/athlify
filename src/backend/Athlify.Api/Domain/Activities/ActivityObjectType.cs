using Athlify.Model.Activities;
using HotChocolate.Types.Relay;

namespace Athlify.Api.Domain.Activities;

/// <summary>The GraphQL shape of <see cref="Activity"/>: a Relay node without the internal fields.</summary>
[ObjectType<Activity>]
public static partial class ActivityObjectType
{
    static partial void Configure(IObjectTypeDescriptor<Activity> descriptor)
    {
        descriptor.ImplementsNode()
            .IdField(x => x.Id)
            .ResolveNodeWith(typeof(ActivityNode).GetMethod(nameof(ActivityNode.GetAsync))!);
        descriptor.Ignore(x => x.UserId);
        descriptor.Ignore(x => x.DeletedAt);
        descriptor.Ignore(x => x.BikeId);
        descriptor.Ignore(x => x.TypeId);
        descriptor.Ignore(x => x.MergedIntoId);
        descriptor.Ignore(x => x.MergedInto);
        descriptor.Ignore(x => x.MergedActivities);
    }

    /// <summary>The originals of a merged activity, oldest first; empty for every other activity.</summary>
    public static async Task<IReadOnlyList<Activity>> GetMergedActivitiesAsync(
        [Parent(requires: nameof(Activity.Id))] Activity activity,
        MergedActivitiesDataLoader originals,
        CancellationToken cancellationToken)
        => await originals.LoadRequiredAsync(activity.Id, cancellationToken);
}
