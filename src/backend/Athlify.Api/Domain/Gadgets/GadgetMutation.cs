using Athlify.Api.Domain.Common;
using Athlify.Model.Database;
using Athlify.Model.Gadgets;
using GreenDonut.Data;

namespace Athlify.Api.Domain.Gadgets;

[MutationType]
public sealed partial class GadgetMutation(GadgetCrud crud)
{
    public Task<Gadget> CreateGadget(
        GadgetInput gadget,
        QueryContext<Gadget> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
        => crud.CreateAsync(gadget, query, db, cancellationToken);

    public Task<Gadget?> UpdateGadget(
        [ID<Gadget>] int id,
        GadgetInput gadget,
        QueryContext<Gadget> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
        => crud.UpdateAsync(id, gadget, query, db, cancellationToken);

    [ID<Gadget>]
    public Task<int?> DeleteGadget(
        [ID<Gadget>] int id,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
        => crud.DeleteAsync(id, db, cancellationToken);
}
