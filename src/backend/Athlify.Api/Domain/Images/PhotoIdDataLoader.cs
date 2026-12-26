using Athlify.Model.Database;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Images;

public sealed class PhotoIdDataLoader(
    IServiceScopeFactory scopes,
    IBatchScheduler batchScheduler,
    DataLoaderOptions options)
    : BatchDataLoader<ImageOwner, Guid?>(batchScheduler, options)
{
    protected override async Task<IReadOnlyDictionary<ImageOwner, Guid?>> LoadBatchAsync(
        IReadOnlyList<ImageOwner> keys,
        CancellationToken cancellationToken)
    {
        await using var scope = scopes.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        var bikeIds = keys.Where(key => key.Kind == ImageOwnerKind.Bike).Select(key => (int?)key.Id).ToList();
        var gadgetIds = keys.Where(key => key.Kind == ImageOwnerKind.Gadget).Select(key => (int?)key.Id).ToList();
        var userIds = keys.Where(key => key.Kind == ImageOwnerKind.User).Select(key => (int?)key.Id).ToList();
        var images = await db.Images
            .AsNoTracking()
            .Where(image => bikeIds.Contains(image.BikeId) || gadgetIds.Contains(image.GadgetId))
            .Select(image => new { image.BikeId, image.GadgetId, image.AvatarUserId, image.Uid })
            .ToListAsync(cancellationToken);
        if (userIds.Count > 0)
        {
            images.AddRange(await db.Images
                .IgnoreQueryFilters([AthlifyDbContext.OwnerFilter])
                .AsNoTracking()
                .Where(image => userIds.Contains(image.AvatarUserId))
                .Select(image => new { image.BikeId, image.GadgetId, image.AvatarUserId, image.Uid })
                .ToListAsync(cancellationToken));
        }

        var photoIds = images.ToDictionary(
            image => image switch
            {
                { BikeId: { } bikeId } => new ImageOwner(ImageOwnerKind.Bike, bikeId),
                { GadgetId: { } gadgetId } => new ImageOwner(ImageOwnerKind.Gadget, gadgetId),
                _ => new ImageOwner(ImageOwnerKind.User, image.AvatarUserId!.Value),
            },
            image => image.Uid);
        return keys.Distinct().ToDictionary(key => key, key => photoIds.TryGetValue(key, out var uid) ? uid : (Guid?)null);
    }
}
