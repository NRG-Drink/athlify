using HotChocolate.Types.Relay;
using Athlify.Model.Bikes;

namespace Athlify.Api.Domain.Maintenance;

/// <summary>The GraphQL shape of <see cref="MaintenanceCycle"/>: a Relay node without the internal fields.</summary>
[ObjectType<MaintenanceCycle>]
public static partial class MaintenanceCycleObjectType
{
    static partial void Configure(IObjectTypeDescriptor<MaintenanceCycle> descriptor)
    {
        descriptor.ImplementsNode()
            .IdField(x => x.Id)
            .ResolveNodeWith(typeof(MaintenanceCycleNode).GetMethod(nameof(MaintenanceCycleNode.GetAsync))!);
        descriptor.Ignore(x => x.UserId);
        descriptor.Ignore(x => x.BikeId);
        descriptor.Ignore(x => x.GadgetId);
    }

    public static async Task<double> GetDistanceSinceServiceAsync(
        [Parent(requires: nameof(MaintenanceCycle.Id))] MaintenanceCycle cycle,
        MaintenanceProgressDataLoader progress,
        CancellationToken cancellationToken)
        => (await progress.LoadRequiredAsync(cycle.Id, cancellationToken)).DistanceSinceService;

    public static async Task<int?> GetDaysSinceServiceAsync(
        [Parent(requires: nameof(MaintenanceCycle.Id))] MaintenanceCycle cycle,
        MaintenanceProgressDataLoader progress,
        CancellationToken cancellationToken)
        => (await progress.LoadRequiredAsync(cycle.Id, cancellationToken)).DaysSinceService;

    public static async Task<MaintenanceStatus> GetStatusAsync(
        [Parent(requires: nameof(MaintenanceCycle.Id))] MaintenanceCycle cycle,
        MaintenanceProgressDataLoader progress,
        CancellationToken cancellationToken)
        => (await progress.LoadRequiredAsync(cycle.Id, cancellationToken)).Status;
}
