using Athlify.Model.Database;

namespace Athlify.Api.Domain.Maintenance;

[QueryType]
public sealed partial class MaintenanceCycleQuery
{
    public async Task<int> GetDueMaintenanceCycleCount(
        AthlifyDbContext db,
        MaintenanceProgressQuery progressQuery,
        CancellationToken cancellationToken)
    {
        var cycles = await progressQuery.LoadAsync(db, db.MaintenanceCycles, cancellationToken);
        return cycles.Values.Count(c => c.Status == MaintenanceStatus.Due);
    }
}
