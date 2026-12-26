using Microsoft.Extensions.Options;
using SkiaSharp;
using System.Net.Http.Headers;

namespace Athlify.Api.Domain.Images;

/// <summary>Reads and validates the image body of an equipment photo upload.</summary>
public sealed class ImageUploadReader(IOptions<VehiclePhotoOptions> options)
{
    private readonly int _maxFileSizeBytes = options.Value.MaxFileSizeBytes;
    private const long MaxDecodedPixelCount = 16_000_000;
    private const int MaxDimension = 10_000;

    public async Task<(ImageUpload? Image, IResult? Error)> ReadAsync(
        HttpRequest request,
        CancellationToken cancellationToken)
    {
        if (request.ContentLength > _maxFileSizeBytes)
        {
            return (null, PhotoError(StatusCodes.Status413PayloadTooLarge, "PHOTO_TOO_LARGE"));
        }

        if (!TryGetAllowedContentType(request.ContentType, out var contentType))
        {
            return (null, PhotoError(StatusCodes.Status415UnsupportedMediaType, "PHOTO_UNSUPPORTED_TYPE"));
        }

        var (data, tooLarge) = await ReadBoundedAsync(request.Body, cancellationToken);
        if (tooLarge)
        {
            return (null, PhotoError(StatusCodes.Status413PayloadTooLarge, "PHOTO_TOO_LARGE"));
        }

        if (data.Length == 0)
        {
            return (null, PhotoError(StatusCodes.Status400BadRequest, "PHOTO_EMPTY"));
        }

        var validationError = ValidateImage(data, contentType);
        if (validationError is not null)
        {
            return (null, PhotoError(
                validationError == "PHOTO_TOO_LARGE_DIMENSIONS"
                    ? StatusCodes.Status413PayloadTooLarge
                    : StatusCodes.Status400BadRequest,
                validationError));
        }

        return (new ImageUpload(contentType, data), null);
    }

    public IResult Image(string contentType, byte[] data, HttpContext context)
    {
        context.Response.Headers.CacheControl = "private, no-store";
        context.Response.Headers.XContentTypeOptions = "nosniff";
        return Results.Bytes(data, contentType);
    }

    private async Task<(byte[] Data, bool TooLarge)> ReadBoundedAsync(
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

            if (buffer.Length + read > _maxFileSizeBytes)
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

    private static IResult PhotoError(int statusCode, string code)
        => Results.Json(new { code }, statusCode: statusCode);
}
