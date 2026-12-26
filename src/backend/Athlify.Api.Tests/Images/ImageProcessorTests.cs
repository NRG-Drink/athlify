using Athlify.Api.Domain.Images;
using Athlify.Model.Images;
using SkiaSharp;
using System.Text;

namespace Athlify.Api.Tests.Images;

[Category("#Unit")]
[Category("Domain")]
public sealed class ImageProcessorTests
{
    private readonly TestPhotos _photos = new();

    [Test]
    [Arguments(SKEncodedImageFormat.Jpeg, 8160, 6120)]
    [Arguments(SKEncodedImageFormat.Png, 4000, 3000)]
    [Arguments(SKEncodedImageFormat.Webp, 3000, 2250)]
    public async Task EverySizeIsAWebpWithItsLongEdge(SKEncodedImageFormat format, int width, int height)
    {
        var variants = await ProcessAsync(_photos.Create(format, width, height));

        await Assert.That(Describe(variants[ImageSize.Px2560])).IsEqualTo("Webp 2560x1920");
        await Assert.That(Describe(variants[ImageSize.Px1200])).IsEqualTo("Webp 1200x900");
        await Assert.That(Describe(variants[ImageSize.Px600])).IsEqualTo("Webp 600x450");
        await Assert.That(Describe(variants[ImageSize.Px200])).IsEqualTo("Webp 200x150");
    }

    [Test]
    public async Task ASmallImageIsNotUpscaled()
    {
        var variants = await ProcessAsync(_photos.Create(width: 300, height: 200));

        await Assert.That(Describe(variants[ImageSize.Px2560])).IsEqualTo("Webp 300x200");
        await Assert.That(Describe(variants[ImageSize.Px1200])).IsEqualTo("Webp 300x200");
        await Assert.That(Describe(variants[ImageSize.Px600])).IsEqualTo("Webp 300x200");
        await Assert.That(Describe(variants[ImageSize.Px200])).IsEqualTo("Webp 200x133");
    }

    [Test]
    [Arguments((ushort)1, "Webp 40x20", true, false)]
    [Arguments((ushort)3, "Webp 40x20", false, true)]
    [Arguments((ushort)6, "Webp 20x40", true, false)]
    [Arguments((ushort)8, "Webp 20x40", false, true)]
    public async Task TheExifOrientationIsApplied(ushort orientation, string shape, bool redFirst, bool redLast)
    {
        var variants = await ProcessAsync(_photos.CreateRotatedJpeg(40, 20, orientation));

        using var full = SKBitmap.Decode(variants[ImageSize.Px2560]);
        await Assert.That(Describe(variants[ImageSize.Px2560])).IsEqualTo(shape);
        await Assert.That(full.GetPixel(2, 2).Red > 200).IsEqualTo(redFirst);
        await Assert.That(full.GetPixel(full.Width - 3, full.Height - 3).Red > 200).IsEqualTo(redLast);
    }

    [Test]
    public async Task MetadataIsRemoved()
    {
        var variants = await ProcessAsync(_photos.CreateRotatedJpeg(40, 20, 6));

        await Assert.That(variants.Values.Any(data => Encoding.Latin1.GetString(data).Contains("Exif"))).IsFalse();
    }

    [Test]
    public async Task UndecodableBytesGiveNoImage()
    {
        using var processor = new ImageProcessor();

        var variants = await processor.ProcessAsync(new ImageUpload("no image"u8.ToArray()), CancellationToken.None);

        await Assert.That(variants).IsNull();
    }

    private async Task<IReadOnlyDictionary<ImageSize, byte[]>> ProcessAsync(byte[] data)
    {
        using var processor = new ImageProcessor();
        return (await processor.ProcessAsync(new ImageUpload(data), CancellationToken.None))!;
    }

    private string Describe(byte[] data)
    {
        using var codec = SKCodec.Create(new MemoryStream(data));
        return $"{codec.EncodedFormat} {codec.Info.Width}x{codec.Info.Height}";
    }
}
