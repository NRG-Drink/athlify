using Athlify.Api.Database;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Vehicles;

public sealed class VehiclePhotoPresenceDataLoader(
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
        var vehicleIdsWithPhotos = await db.VehiclePhotos
            .AsNoTracking()
            .Where(photo => keys.Contains(photo.VehicleId))
            .Select(photo => photo.VehicleId)
            .ToListAsync(cancellationToken);
        var photoIds = vehicleIdsWithPhotos.ToHashSet();
        return keys.Distinct().ToDictionary(vehicleId => vehicleId, photoIds.Contains);
    }
}
