using System.Net.Http.Headers;
using Microsoft.EntityFrameworkCore;
using SkiaSharp;
using Athlify.Model.Bikes;
using Athlify.Model.Database;

namespace Athlify.Api.Domain.Bikes;

public static class BikePhotoEndpoints
{
    private const int MaxFileSizeBytes = 5 * 1024 * 1024;
    private const long MaxDecodedPixelCount = 16_000_000;
    private const int MaxDimension = 10_000;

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
        CancellationToken cancellationToken)
    {
        var photo = await db.BikePhotos
            .Join(db.Bikes.Where(bike => bike.Uid == uid),
                photo => photo.BikeId,
                bike => bike.Id,
                (photo, _) => new { photo.ContentType, photo.Data })
            .AsNoTracking()
            .SingleOrDefaultAsync(cancellationToken);
        if (photo is null)
        {
            return Results.NotFound();
        }

        SetPrivateImageHeaders(context);
        return Results.Bytes(photo.Data, photo.ContentType);
    }

    private static async Task<IResult> PutAsync(
        Guid uid,
        HttpRequest request,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        if (request.ContentLength is > MaxFileSizeBytes)
        {
            return PhotoError(StatusCodes.Status413PayloadTooLarge, "PHOTO_TOO_LARGE");
        }

        if (!TryGetAllowedContentType(request.ContentType, out var contentType))
        {
            return PhotoError(StatusCodes.Status415UnsupportedMediaType, "PHOTO_UNSUPPORTED_TYPE");
        }

        var (data, tooLarge) = await ReadBoundedAsync(request.Body, cancellationToken);
        if (tooLarge)
        {
            return PhotoError(StatusCodes.Status413PayloadTooLarge, "PHOTO_TOO_LARGE");
        }
        if (data.Length == 0)
        {
            return PhotoError(StatusCodes.Status400BadRequest, "PHOTO_EMPTY");
        }

        var validationError = ValidateImage(data, contentType);
        if (validationError is not null)
        {
            return PhotoError(
                validationError == "PHOTO_TOO_LARGE_DIMENSIONS"
                    ? StatusCodes.Status413PayloadTooLarge
                    : StatusCodes.Status400BadRequest,
                validationError);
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
                ContentType = contentType,
                Data = data,
            });
        }
        else
        {
            photo.ContentType = contentType;
            photo.Data = data;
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

    private static async Task<(byte[] Data, bool TooLarge)> ReadBoundedAsync(
        Stream body,
        CancellationToken cancellationToken)
    {
        using var buffer = new MemoryStream();
        var chunk = new byte[81920];
        while (true)
        {
            var read = await body.ReadAsync(chunk, cancellationToken);
            if (read == 0)
            {
                return (buffer.ToArray(), false);
            }

            if (buffer.Length + read > MaxFileSizeBytes)
            {
                return ([], true);
            }

            buffer.Write(chunk, 0, read);
        }
    }

    private static bool TryGetAllowedContentType(string? value, out string contentType)
    {
        contentType = string.Empty;
        if (!MediaTypeHeaderValue.TryParse(value, out var parsed) || parsed.MediaType is null)
        {
            return false;
        }

        contentType = parsed.MediaType.ToLowerInvariant();
        return contentType is "image/jpeg" or "image/png" or "image/webp";
    }

    private static string? ValidateImage(byte[] data, string declaredContentType)
    {
        using var stream = new MemoryStream(data, writable: false);
        using var codec = SKCodec.Create(stream);
        if (codec is null)
        {
            return "PHOTO_INVALID_IMAGE";
        }

        var detectedContentType = codec.EncodedFormat switch
        {
            SKEncodedImageFormat.Jpeg => "image/jpeg",
            SKEncodedImageFormat.Png => "image/png",
            SKEncodedImageFormat.Webp => "image/webp",
            _ => null,
        };
        if (detectedContentType is null)
        {
            return "PHOTO_UNSUPPORTED_TYPE";
        }
        if (!string.Equals(declaredContentType, detectedContentType, StringComparison.Ordinal))
        {
            return "PHOTO_CONTENT_TYPE_MISMATCH";
        }

        var info = codec.Info;
        if (info.Width <= 0 ||
            info.Height <= 0 ||
            info.Width > MaxDimension ||
            info.Height > MaxDimension ||
            (long)info.Width * info.Height > MaxDecodedPixelCount)
        {
            return "PHOTO_TOO_LARGE_DIMENSIONS";
        }

        stream.Position = 0;
        using var bitmap = SKBitmap.Decode(stream);
        return bitmap is null ? "PHOTO_INVALID_IMAGE" : null;
    }

    private static IResult PhotoError(int statusCode, string code) =>
        Results.Json(new { code }, statusCode: statusCode);

    private static void SetPrivateImageHeaders(HttpContext context)
    {
        context.Response.Headers.CacheControl = "private, no-store";
        context.Response.Headers.XContentTypeOptions = "nosniff";
    }
}
