using Athlify.Model.Bikes;
using Athlify.Model.Database;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Images;

public sealed class BikePhotoEndpoints
{
    public async Task<IResult> GetAsync(
        [FromRoute] Guid uid,
        HttpContext context,
        [FromServices] AthlifyDbContext db,
        [FromServices] ImageUploadReader reader,
        CancellationToken cancellationToken)
    {
        var photo = await db.BikePhotos
            .Join(db.Bikes.Where(bike => bike.Uid == uid),
                photo => photo.BikeId,
                bike => bike.Id,
                (photo, _) => new { photo.ContentType, photo.Data })
            .AsNoTracking()
            .SingleOrDefaultAsync(cancellationToken);
        return photo is null ? Results.NotFound() : reader.Image(photo.ContentType, photo.Data, context);
    }

    public async Task<IResult> PutAsync(
        [FromRoute] Guid uid,
        HttpRequest request,
        [FromServices] AthlifyDbContext db,
        [FromServices] ImageUploadReader reader,
        CancellationToken cancellationToken)
    {
        var (upload, error) = await reader.ReadAsync(request, cancellationToken);
        if (error is not null)
        {
            return error;
        }

        var bikeId = await db.Bikes
            .Where(bike => bike.Uid == uid)
            .Select(bike => (int?)bike.Id)
            .SingleOrDefaultAsync(cancellationToken);
        if (bikeId is null)
        {
            return Results.NotFound();
        }

        var photo = await db.BikePhotos
            .SingleOrDefaultAsync(existing => existing.BikeId == bikeId.Value, cancellationToken);
        if (photo is null)
        {
            db.BikePhotos.Add(new BikePhoto
            {
                BikeId = bikeId.Value,
                ContentType = upload!.ContentType,
                Data = upload.Data,
            });
        }
        else
        {
            photo.ContentType = upload!.ContentType;
            photo.Data = upload.Data;
        }

        await db.SaveChangesAsync(cancellationToken);
        return Results.NoContent();
    }

    public async Task<IResult> DeleteAsync(
        [FromRoute] Guid uid,
        [FromServices] AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var bikeId = await db.Bikes
            .Where(bike => bike.Uid == uid)
            .Select(bike => (int?)bike.Id)
            .SingleOrDefaultAsync(cancellationToken);
        if (bikeId is null)
        {
            return Results.NotFound();
        }

        var photo = await db.BikePhotos
            .SingleOrDefaultAsync(existing => existing.BikeId == bikeId.Value, cancellationToken);
        if (photo is not null)
        {
            db.BikePhotos.Remove(photo);
            await db.SaveChangesAsync(cancellationToken);
        }

        return Results.NoContent();
    }
}
