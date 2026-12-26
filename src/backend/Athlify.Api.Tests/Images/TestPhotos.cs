using SkiaSharp;
using System.Buffers.Binary;

namespace Athlify.Api.Tests.Images;

public sealed class TestPhotos
{
    public byte[] Create(
        SKEncodedImageFormat format = SKEncodedImageFormat.Png,
        int width = 1,
        int height = 1,
        SKColor color = default)
    {
        using var bitmap = new SKBitmap(width, height);
        bitmap.Erase(color == default ? SKColors.Cyan : color);
        using var data = bitmap.Encode(format, 100);
        return data.ToArray();
    }

    /// <summary>A JPEG whose left half is red and right half blue, stored with an EXIF orientation.</summary>
    public byte[] CreateRotatedJpeg(int width, int height, ushort orientation)
    {
        using var bitmap = new SKBitmap(width, height);
        using (var canvas = new SKCanvas(bitmap))
        {
            canvas.Clear(SKColors.Blue);
            using var paint = new SKPaint { Color = SKColors.Red };
            canvas.DrawRect(0, 0, width / 2f, height, paint);
        }

        using var data = bitmap.Encode(SKEncodedImageFormat.Jpeg, 100);
        var jpeg = data.ToArray();
        byte[] exif =
        [
            0xFF, 0xE1, 0, 34,
            (byte)'E', (byte)'x', (byte)'i', (byte)'f', 0, 0,
            (byte)'I', (byte)'I', 42, 0, 8, 0, 0, 0,
            1, 0,
            0x12, 0x01, 3, 0, 1, 0, 0, 0, 0, 0, 0, 0,
            0, 0, 0, 0,
        ];
        BinaryPrimitives.WriteUInt16LittleEndian(exif.AsSpan(28), orientation);
        return [.. jpeg[..2], .. exif, .. jpeg[2..]];
    }
}
