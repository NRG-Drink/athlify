using Athlify.Api.Domain.Common;

namespace Athlify.Api.Domain.Vehicles;

/// <summary>One validated primary photo for a bicycle.</summary>
public sealed class VehiclePhoto : IOwned
{
    public int VehicleId { get; set; }

    public int UserId { get; set; }

    public string ContentType { get; set; } = string.Empty;

    public byte[] Data { get; set; } = [];
}
