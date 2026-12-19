using Athlify.Api.Domain.Common;
using Athlify.Model.Bikes;
using Athlify.Model.Common;
using Athlify.Model.Database;
using Athlify.Model.Gadgets;
using GreenDonut.Data;
using HotChocolate.Types.Relay;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Maintenance;

[MutationType]
public sealed partial class MaintenanceCycleMutation(
    MaintenanceCycleValidation maintenanceCycleValidation,
    MaintenanceCycleNode maintenanceCycleNode,
    TimeProvider timeProvider)
{
    private DateOnly Today
        => timeProvider.UtcToday();

    public async Task<MaintenanceCycle> CreateMaintenanceCycle(
        MaintenanceCycleInput maintenanceCycle,
        QueryContext<MaintenanceCycle> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        maintenanceCycleValidation.ThrowIfInvalid(maintenanceCycle, Today);
        var created = new MaintenanceCycle();
        await ApplyAsync(created, maintenanceCycle, db, cancellationToken);
        db.MaintenanceCycles.Add(created);
        await db.SaveChangesAsync(cancellationToken);
        return (await maintenanceCycleNode.GetAsync(created.Id, query, db, cancellationToken))!;
    }

    public async Task<MaintenanceCycle?> UpdateMaintenanceCycle(
        [ID<MaintenanceCycle>] int id,
        MaintenanceCycleInput maintenanceCycle,
        QueryContext<MaintenanceCycle> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        maintenanceCycleValidation.ThrowIfInvalid(maintenanceCycle, Today);
        var existing = await db.MaintenanceCycles.FirstOrDefaultAsync(m => m.Id == id, cancellationToken);
        if (existing is null)
        {
            return null;
        }

        await ApplyAsync(existing, maintenanceCycle, db, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
        return await maintenanceCycleNode.GetAsync(id, query, db, cancellationToken);
    }

    [ID<MaintenanceCycle>]
    public async Task<int?> DeleteMaintenanceCycle(
        [ID<MaintenanceCycle>] int id,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var existing = await db.MaintenanceCycles.FirstOrDefaultAsync(m => m.Id == id, cancellationToken);
        if (existing is null)
        {
            return null;
        }

        db.MaintenanceCycles.Remove(existing);
        await db.SaveChangesAsync(cancellationToken);
        return id;
    }

    private static async Task ApplyAsync(
        MaintenanceCycle target,
        MaintenanceCycleInput input,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var bike = await Links.LoadOptionalAsync(db.Bikes, input.BikeId, "Bicycle", cancellationToken);
        var gadget = await Links.LoadOptionalAsync(db.Gadgets, input.GadgetId, "Gadget", cancellationToken);

        target.Bike = bike;
        target.BikeId = bike?.Id;
        target.Gadget = gadget;
        target.GadgetId = gadget?.Id;
        target.Name = input.Name.Trim();
        target.IntervalDistance = input.IntervalDistance;
        target.IntervalDays = input.IntervalDays;
        target.LastServiceDate = input.LastServiceDate;
        target.Description = Text.OrNull(input.Description);
    }
}
