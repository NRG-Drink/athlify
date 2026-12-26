using SkiaSharp;
using System.Net.Http.Headers;

namespace Athlify.Api.Domain.Images;

/// <summary>Reads the image body of an upload and checks it without decoding the pixels.</summary>
public sealed class ImageUploadReader
{
    /// <summary>Largest accepted upload; the app resizes a photo before it sends it.</summary>
    private const int MaxFileSizeBytes = 20 * 1024 * 1024;
    private const long MaxJpegPixelCount = 64_000_000;
    private const long MaxOtherPixelCount = 16_000_000;
    private const int MaxDimension = 10_000;

    public async Task<(ImageUpload? Image, IResult? Error)> ReadAsync(
        HttpRequest request,
        CancellationToken cancellationToken)
    {
        if (request.ContentLength > MaxFileSizeBytes)
        {
            return (null, Error(StatusCodes.Status413PayloadTooLarge, "PHOTO_TOO_LARGE"));
        }

        if (!TryGetAllowedContentType(request.ContentType, out var contentType))
        {
            return (null, Error(StatusCodes.Status415UnsupportedMediaType, "PHOTO_UNSUPPORTED_TYPE"));
        }

        var (data, tooLarge) = await ReadBoundedAsync(request.Body, cancellationToken);
        if (tooLarge)
        {
            return (null, Error(StatusCodes.Status413PayloadTooLarge, "PHOTO_TOO_LARGE"));
        }

        if (data.Length == 0)
        {
            return (null, Error(StatusCodes.Status400BadRequest, "PHOTO_EMPTY"));
        }

        var validationError = ValidateHeader(data, contentType);
        if (validationError is not null)
        {
            return (null, Error(
                validationError == "PHOTO_TOO_LARGE_DIMENSIONS"
                    ? StatusCodes.Status413PayloadTooLarge
                    : StatusCodes.Status400BadRequest,
                validationError));
        }

        return (new ImageUpload(data), null);
    }

    public IResult Error(int statusCode, string code)
        => Results.Json(new { code }, statusCode: statusCode);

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

            if (buffer.Length + read > MaxFileSizeBytes)
            {
                return ([], true);
            }

            buffer.Write(chunk, 0, read);
        }
    }

    private bool TryGetAllowedContentType(string? value, out string contentType)
    {
        contentType = string.Empty;
        if (!MediaTypeHeaderValue.TryParse(value, out var parsed) || parsed.MediaType is null)
        {
            return false;
        }

        contentType = parsed.MediaType.ToLowerInvariant();
        return contentType is "image/jpeg" or "image/png" or "image/webp";
    }

    private string? ValidateHeader(byte[] data, string declaredContentType)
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
        var maxPixelCount = codec.EncodedFormat == SKEncodedImageFormat.Jpeg
            ? MaxJpegPixelCount
            : MaxOtherPixelCount;
        return info.Width <= 0 ||
            info.Height <= 0 ||
            info.Width > MaxDimension ||
            info.Height > MaxDimension ||
            (long)info.Width * info.Height > maxPixelCount
                ? "PHOTO_TOO_LARGE_DIMENSIONS"
                : null;
    }
}
