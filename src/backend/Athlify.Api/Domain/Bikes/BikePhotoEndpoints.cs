using Microsoft.EntityFrameworkCore;
using Athlify.Api.Domain.Common;
using Athlify.Model.Bikes;
using Athlify.Model.Database;

namespace Athlify.Api.Domain.Bikes;

public static class BikePhotoEndpoints
{
    public static IEndpointRouteBuilder MapBikePhotoEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/api").RequireAuthorization();
        group.MapGet("/bikes/{uid:guid}/photo", GetAsync);
        group.MapPut("/bikes/{uid:guid}/photo", PutAsync);
        group.MapDelete("/bikes/{uid:guid}/photo", DeleteAsync);
        return endpoints;
    }

    private static async Task<IResult> GetAsync(
        Guid uid,
        HttpContext context,
        AthlifyDbContext db,
        PhotoUploadReader reader,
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

    private static async Task<IResult> PutAsync(
        Guid uid,
        HttpRequest request,
        AthlifyDbContext db,
        PhotoUploadReader reader,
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

    private static async Task<IResult> DeleteAsync(
        Guid uid,
        AthlifyDbContext db,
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
