using Microsoft.EntityFrameworkCore;

namespace Athlify.Seed.Core;

/// <summary>Seeds, clears and counts areas of one user; every area runs in its own transaction.</summary>
public sealed class SeedRunner(SeedRegistry registry)
{
    /// <summary>
    /// Seeds the named areas after their prerequisites. An area that already holds rows of the user is skipped;
    /// with <paramref name="reset"/> the named areas are cleared first.
    /// </summary>
    public async Task<IReadOnlyList<AreaResult>> SeedAsync(
        SeedContext context,
        IReadOnlyCollection<string> areas,
        bool reset,
        CancellationToken cancellationToken,
        IProgress<AreaResult>? progress = null)
    {
        var results = new List<AreaResult>();
        if (reset)
        {
            results.AddRange(await ClearAsync(context, areas, cancellationToken, progress));
        }

        foreach (var seeder in registry.Resolve(areas, includePrerequisites: true))
        {
            var existing = await seeder.CountAsync(context, cancellationToken);
            if (existing > 0)
            {
                var skipped = new AreaResult(seeder.Name, AreaAction.Skipped, existing);
                results.Add(skipped);
                progress?.Report(skipped);
                continue;
            }

            var inserted = await InTransactionAsync(context, () => seeder.SeedAsync(context, cancellationToken), cancellationToken);
            var seeded = new AreaResult(seeder.Name, AreaAction.Seeded, inserted);
            results.Add(seeded);
            progress?.Report(seeded);
        }

        return results;
    }

    /// <summary>Clears the named areas, dependents first, and nothing that was not named.</summary>
    public async Task<IReadOnlyList<AreaResult>> ClearAsync(
        SeedContext context,
        IReadOnlyCollection<string> areas,
        CancellationToken cancellationToken,
        IProgress<AreaResult>? progress = null)
    {
        var results = new List<AreaResult>();
        foreach (var seeder in registry.Resolve(areas, includePrerequisites: false).Reverse())
        {
            var removed = await InTransactionAsync(context, () => seeder.ClearAsync(context, cancellationToken), cancellationToken);
            var cleared = new AreaResult(seeder.Name, AreaAction.Cleared, removed);
            results.Add(cleared);
            progress?.Report(cleared);
        }

        return results;
    }

    public async Task<IReadOnlyList<AreaResult>> StatusAsync(
        SeedContext context,
        CancellationToken cancellationToken,
        IProgress<AreaResult>? progress = null)
    {
        var results = new List<AreaResult>();
        foreach (var seeder in registry.All)
        {
            var counted = new AreaResult(seeder.Name, AreaAction.Counted, await seeder.CountAsync(context, cancellationToken));
            results.Add(counted);
            progress?.Report(counted);
        }

        return results;
    }

    private static async Task<int> InTransactionAsync(SeedContext context, Func<Task<int>> work, CancellationToken cancellationToken)
    {
        await using var transaction = await context.Db.Database.BeginTransactionAsync(cancellationToken);
        try
        {
            var rows = await work();
            await transaction.CommitAsync(cancellationToken);
            return rows;
        }
        finally
        {
            context.Db.ChangeTracker.Clear();
        }
    }
}
