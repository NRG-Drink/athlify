using Athlify.Model.Database;
using Athlify.Model.Images;
using Microsoft.EntityFrameworkCore;
using System.Linq.Expressions;

namespace Athlify.Api.Domain.Images;

/// <summary>Finds, replaces and removes the photo of a bicycle, gadget or user.</summary>
public sealed class ImageStore
{
    public async Task<ImageOwner?> FindOwnerAsync(
        AthlifyDbContext db,
        ImageOwnerKind kind,
        Guid uid,
        CancellationToken cancellationToken)
    {
        var ids = kind switch
        {
            ImageOwnerKind.Bike => db.Bikes.Where(bike => bike.Uid == uid).Select(bike => (int?)bike.Id),
            ImageOwnerKind.Gadget => db.Gadgets.Where(gadget => gadget.Uid == uid).Select(gadget => (int?)gadget.Id),
            _ => throw new ArgumentOutOfRangeException(nameof(kind)),
        };
        var id = await ids.SingleOrDefaultAsync(cancellationToken);
        return id is null ? null : new ImageOwner(kind, id.Value);
    }

    public async Task ReplaceAsync(
        AthlifyDbContext db,
        ImageOwner owner,
        IReadOnlyDictionary<ImageSize, byte[]> variants,
        CancellationToken cancellationToken)
    {
        await RemoveExistingAsync(db, owner, cancellationToken);
        db.Images.Add(new Image
        {
            BikeId = owner.Kind == ImageOwnerKind.Bike ? owner.Id : null,
            GadgetId = owner.Kind == ImageOwnerKind.Gadget ? owner.Id : null,
            AvatarUserId = owner.Kind == ImageOwnerKind.User ? owner.Id : null,
            Variants = [.. variants.Select(variant => new ImageVariant { Size = variant.Key, Data = variant.Value })],
        });
        await db.SaveChangesAsync(cancellationToken);
    }

    public async Task RemoveAsync(AthlifyDbContext db, ImageOwner owner, CancellationToken cancellationToken)
    {
        await RemoveExistingAsync(db, owner, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
    }

    private async Task RemoveExistingAsync(AthlifyDbContext db, ImageOwner owner, CancellationToken cancellationToken)
    {
        Expression<Func<Image, bool>> ownedBy = owner.Kind switch
        {
            ImageOwnerKind.Bike => image => image.BikeId == owner.Id,
            ImageOwnerKind.Gadget => image => image.GadgetId == owner.Id,
            ImageOwnerKind.User => image => image.AvatarUserId == owner.Id,
            _ => throw new ArgumentOutOfRangeException(nameof(owner)),
        };
        var existing = await db.Images
            .Include(image => image.Variants)
            .SingleOrDefaultAsync(ownedBy, cancellationToken);
        if (existing is not null)
        {
            db.Images.Remove(existing);
        }
    }
}
