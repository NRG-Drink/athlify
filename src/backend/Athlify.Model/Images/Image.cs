using Athlify.Model.Common;

namespace Athlify.Model.Images;

/// <summary>A processed photo of one bicycle or gadget; a new upload creates a new image.</summary>
public sealed class Image : Entity, IOwned
{
    public int UserId { get; set; }

    public int? BikeId { get; set; }

    public int? GadgetId { get; set; }

    public List<ImageVariant> Variants { get; set; } = [];
}
