using Microsoft.EntityFrameworkCore;
using Athlify.Model.Database;

namespace Athlify.Api.Domain.Gadgets;

public sealed class GadgetPhotoPresenceDataLoader(
    IServiceScopeFactory scopes,
    IBatchScheduler batchScheduler,
    DataLoaderOptions options)
    : BatchDataLoader<int, bool>(batchScheduler, options)
{
    protected override async Task<IReadOnlyDictionary<int, bool>> LoadBatchAsync(
        IReadOnlyList<int> keys,
        CancellationToken cancellationToken)
    {
        await using var scope = scopes.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        var gadgetIdsWithPhotos = await db.GadgetPhotos
            .AsNoTracking()
            .Where(photo => keys.Contains(photo.GadgetId))
            .Select(photo => photo.GadgetId)
            .ToListAsync(cancellationToken);
        var photoIds = gadgetIdsWithPhotos.ToHashSet();
        return keys.Distinct().ToDictionary(gadgetId => gadgetId, photoIds.Contains);
    }
}
