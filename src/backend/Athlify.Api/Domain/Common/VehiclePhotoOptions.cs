namespace Athlify.Api.Domain.Common;

/// <summary>Limits of bicycle and gadget photo uploads. Environment variable prefix: <c>VehiclePhotos__</c>.</summary>
public sealed class VehiclePhotoOptions
{
    public const string SectionName = "VehiclePhotos";

    /// <summary>Largest accepted upload in bytes (default 5 MiB).</summary>
    public int MaxFileSizeBytes { get; init; } = 5 * 1024 * 1024;

    public bool IsValid()
        => MaxFileSizeBytes > 0;
}
