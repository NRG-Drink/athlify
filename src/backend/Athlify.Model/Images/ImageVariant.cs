using Athlify.Model.Common;

namespace Athlify.Model.Images;

/// <summary>The WebP bytes of one size of an image.</summary>
public sealed class ImageVariant : IOwned
{
    public int ImageId { get; set; }

    public ImageSize Size { get; set; }

    public int UserId { get; set; }

    public byte[] Data { get; set; } = [];
}
