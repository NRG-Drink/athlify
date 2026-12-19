using Athlify.Api.Domain.Common;
using Athlify.Model.Database;
using Athlify.Model.Gadgets;
using GreenDonut.Data;

namespace Athlify.Api.Domain.Gadgets;

public sealed class GadgetNode
{
    public Task<Gadget?> GetAsync(
        [ID<Gadget>] int id,
        QueryContext<Gadget> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
        => Projection.FirstOrDefaultAsync(db.Gadgets, id, query, cancellationToken);
}
