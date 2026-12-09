using Athlify.Api.Domain.Common;

namespace Athlify.Api.Domain.Bikes;

/// <summary>One validated primary photo for a bicycle.</summary>
public sealed class BikePhoto : IOwned
{
    public int BikeId { get; set; }

    public int UserId { get; set; }

    public string ContentType { get; set; } = string.Empty;

    public byte[] Data { get; set; } = [];
}
