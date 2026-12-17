using Athlify.Model.Common;

namespace Athlify.Model.Gadgets;

/// <summary>One validated primary photo for a gadget.</summary>
public sealed class GadgetPhoto : IOwned
{
    public int GadgetId { get; set; }

    public int UserId { get; set; }

    public string ContentType { get; set; } = string.Empty;

    public byte[] Data { get; set; } = [];
}
