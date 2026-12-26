using Athlify.Model.Images;
using SkiaSharp;

namespace Athlify.Api.Domain.Images;

/// <summary>Turns an upload into upright, metadata-free WebP images of every size.</summary>
public sealed class ImageProcessor : IDisposable
{
    private const int MaxConcurrentDecodes = 2;
    private const int WebpQuality = 82;
    private const int DecodeSteps = 8;

    private readonly SemaphoreSlim _decodes = new(MaxConcurrentDecodes);

    private readonly (ImageSize Size, int LongEdge)[] _sizes =
    [
        (ImageSize.Full, 1920),
        (ImageSize.Card, 640),
        (ImageSize.Thumb, 160),
    ];

    public async Task<IReadOnlyDictionary<ImageSize, byte[]>?> ProcessAsync(
        ImageUpload upload,
        CancellationToken cancellationToken)
    {
        await _decodes.WaitAsync(cancellationToken);
        try
        {
            return Process(upload.Data);
        }
        finally
        {
            _decodes.Release();
        }
    }

    public void Dispose()
        => _decodes.Dispose();

    private IReadOnlyDictionary<ImageSize, byte[]>? Process(byte[] data)
    {
        using var stream = new MemoryStream(data, writable: false);
        using var codec = SKCodec.Create(stream);
        if (codec is null)
        {
            return null;
        }

        using var decoded = Decode(codec, _sizes[0].LongEdge);
        if (decoded is null)
        {
            return null;
        }

        var current = Orient(decoded, codec.EncodedOrigin);
        try
        {
            var variants = new Dictionary<ImageSize, byte[]>();
            foreach (var (size, longEdge) in _sizes)
            {
                var resized = Resize(current, longEdge);
                if (resized != current)
                {
                    current.Dispose();
                    current = resized;
                }

                using var encoded = current.Encode(SKEncodedImageFormat.Webp, WebpQuality);
                variants[size] = encoded.ToArray();
            }

            return variants;
        }
        finally
        {
            current.Dispose();
        }
    }

    private SKBitmap? Decode(SKCodec codec, int longEdge)
    {
        var source = codec.Info;
        var sourceLongEdge = Math.Max(source.Width, source.Height);
        var steps = Math.Clamp((int)Math.Ceiling((double)longEdge * DecodeSteps / sourceLongEdge), 1, DecodeSteps);
        var scaled = codec.GetScaledDimensions((float)steps / DecodeSteps);
        if (Math.Max(scaled.Width, scaled.Height) < Math.Min(longEdge, sourceLongEdge))
        {
            scaled = source.Size;
        }

        var info = new SKImageInfo(scaled.Width, scaled.Height, SKColorType.Rgba8888, SKAlphaType.Premul, SKColorSpace.CreateSrgb());
        var bitmap = new SKBitmap(info);
        if (codec.GetPixels(info, bitmap.GetPixels()) is SKCodecResult.Success or SKCodecResult.IncompleteInput)
        {
            return bitmap;
        }

        bitmap.Dispose();
        return null;
    }

    private SKBitmap Orient(SKBitmap source, SKEncodedOrigin origin)
    {
        var width = source.Width;
        var height = source.Height;
        var swapsAxes = origin is SKEncodedOrigin.LeftTop or SKEncodedOrigin.RightTop
            or SKEncodedOrigin.RightBottom or SKEncodedOrigin.LeftBottom;
        var matrix = origin switch
        {
            SKEncodedOrigin.TopRight => new SKMatrix(-1, 0, width, 0, 1, 0, 0, 0, 1),
            SKEncodedOrigin.BottomRight => new SKMatrix(-1, 0, width, 0, -1, height, 0, 0, 1),
            SKEncodedOrigin.BottomLeft => new SKMatrix(1, 0, 0, 0, -1, height, 0, 0, 1),
            SKEncodedOrigin.LeftTop => new SKMatrix(0, 1, 0, 1, 0, 0, 0, 0, 1),
            SKEncodedOrigin.RightTop => new SKMatrix(0, -1, height, 1, 0, 0, 0, 0, 1),
            SKEncodedOrigin.RightBottom => new SKMatrix(0, -1, height, -1, 0, width, 0, 0, 1),
            SKEncodedOrigin.LeftBottom => new SKMatrix(0, 1, 0, -1, 0, width, 0, 0, 1),
            _ => SKMatrix.Identity,
        };
        var oriented = new SKBitmap(source.Info.WithSize(swapsAxes ? height : width, swapsAxes ? width : height));
        using var canvas = new SKCanvas(oriented);
        canvas.Clear(SKColors.Transparent);
        canvas.SetMatrix(matrix);
        canvas.DrawBitmap(source, 0, 0, new SKSamplingOptions(SKFilterMode.Nearest));
        return oriented;
    }

    private SKBitmap Resize(SKBitmap source, int longEdge)
    {
        var sourceLongEdge = Math.Max(source.Width, source.Height);
        if (sourceLongEdge <= longEdge)
        {
            return source;
        }

        var scale = (double)longEdge / sourceLongEdge;
        var info = source.Info.WithSize(
            Math.Max(1, (int)Math.Round(source.Width * scale)),
            Math.Max(1, (int)Math.Round(source.Height * scale)));
        return source.Resize(info, new SKSamplingOptions(SKFilterMode.Linear, SKMipmapMode.Linear))
            ?? throw new InvalidOperationException("The image could not be resized.");
    }
}
