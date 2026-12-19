using Athlify.Model.Database;

namespace Athlify.Api.Domain.Wahoo;

[QueryType]
public sealed partial class WahooQuery
{
    public Task<WahooStatus> GetWahooStatus(
        AthlifyDbContext db,
        WahooConnections connections,
        CancellationToken cancellationToken)
        => connections.GetStatusAsync(db, cancellationToken);
}
