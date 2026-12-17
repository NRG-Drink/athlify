using Athlify.Model.Bikes;
using Athlify.Model.Database;
using Athlify.Model.Gadgets;
using GreenDonut.Data;
using HotChocolate.Types.Pagination;
using HotChocolate.Types.Relay;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Maintenance;

[QueryType]
public sealed partial class MaintenanceCycleQuery(
    MaintenanceProgressQuery progressQuery,
    MaintenanceCycleValidation validation,
    MaintenancePaging paging)
{
    public async Task<PageConnection<MaintenanceCycle>> GetMaintenanceCycles(
        IReadOnlyList<MaintenanceStatus>? status,
        [ID<Bike>] int? bike,
        [ID<Gadget>] int? gadget,
        [DefaultValue(true)] bool includeRelated,
        PagingArguments pagingArgs,
        QueryContext<MaintenanceCycle> query,
        AthlifyDbContext db,
        MaintenanceProgressDataLoader progressLoader,
        CancellationToken cancellationToken)
    {
        validation.ThrowIfBothParents(bike, gadget);
        var selection = db.MaintenanceCycles.AsNoTracking();
        selection = OfBike(selection, bike, includeRelated);
        selection = OfGadget(selection, gadget, includeRelated);

        var progress = await progressQuery.LoadAsync(db, selection, cancellationToken);
        var names = await selection.Select(c => new { c.Id, c.Name }).ToListAsync(cancellationToken);
        var listed = names
            .Where(c => progress.ContainsKey(c.Id) && IsListed(progress[c.Id].Status, status))
            .Select(c => new MaintenanceUrgency(progress[c.Id].Status, progress[c.Id].WorstShare, c.Name, c.Id))
            .ToList();
        var page = paging.Cut(listed, pagingArgs);

        var ids = page.Items.Select(u => u.Id).ToList();
        var cycles = await db.MaintenanceCycles
            .Where(c => ids.Contains(c.Id))
            .With(query.Include(c => c.Id), sort => sort)
            .ToDictionaryAsync(c => c.Id, cancellationToken);
        var urgencyById = page.Items.ToDictionary(u => u.Id);
        foreach (var id in ids)
        {
            // Cached values live only for the duration of this (one) request.
            // This is to avoid having to load the same progress multiple times in the same request.
            progressLoader.SetCacheEntry(id, Task.FromResult<MaintenanceProgress?>(progress[id]));
        }

        return new PageConnection<MaintenanceCycle>(Page<MaintenanceCycle>.Create(
            [.. ids.Where(cycles.ContainsKey).Select(id => cycles[id])],
            page.HasNextPage,
            page.HasPreviousPage,
            cycle => paging.CursorOf(urgencyById[cycle.Id]),
            listed.Count));
    }

    public async Task<int> GetDueMaintenanceCycleCount(AthlifyDbContext db, CancellationToken cancellationToken)
    {
        var progress = await progressQuery.LoadAsync(db, db.MaintenanceCycles, cancellationToken);
        return progress.Values.Count(c => c.Status == MaintenanceStatus.Due);
    }

    private static bool IsListed(MaintenanceStatus status, IReadOnlyList<MaintenanceStatus>? wanted)
        => wanted?.Contains(status) ?? status != MaintenanceStatus.Inactive;

    private static IQueryable<MaintenanceCycle> OfBike(
        IQueryable<MaintenanceCycle> cycles,
        int? bikeId,
        bool includeRelated)
    {
        if (bikeId is null)
        {
            return cycles;
        }

        return includeRelated
            ? cycles.Where(c => c.BikeId == bikeId || c.Gadget!.Bikes.Any(v => v.Id == bikeId))
            : cycles.Where(c => c.BikeId == bikeId);
    }

    private static IQueryable<MaintenanceCycle> OfGadget(
        IQueryable<MaintenanceCycle> cycles,
        int? gadgetId,
        bool includeRelated)
    {
        if (gadgetId is null)
        {
            return cycles;
        }

        return includeRelated
            ? cycles.Where(c => c.GadgetId == gadgetId || c.Bike!.Gadgets.Any(g => g.Id == gadgetId))
            : cycles.Where(c => c.GadgetId == gadgetId);
    }
}
