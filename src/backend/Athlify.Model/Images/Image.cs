using Athlify.Model.Common;

namespace Athlify.Model.Images;

/// <summary>A processed photo of one bicycle, gadget or user; a new upload creates a new image.</summary>
public sealed class Image : Entity, IOwned
{
    public int UserId { get; set; }

    public int? BikeId { get; set; }

    public int? GadgetId { get; set; }

    /// <summary>Set when the image is the avatar of its owner.</summary>
    public int? AvatarUserId { get; set; }

    public List<ImageVariant> Variants { get; set; } = [];
}
