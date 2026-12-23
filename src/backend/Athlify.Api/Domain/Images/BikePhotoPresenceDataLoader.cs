using Athlify.Model.Database;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Images;

public sealed class BikePhotoPresenceDataLoader(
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
        var bikeIdsWithPhotos = await db.BikePhotos
            .AsNoTracking()
            .Where(photo => keys.Contains(photo.BikeId))
            .Select(photo => photo.BikeId)
            .ToListAsync(cancellationToken);
        var photoIds = bikeIdsWithPhotos.ToHashSet();
        return keys.Distinct().ToDictionary(bikeId => bikeId, photoIds.Contains);
    }
}
