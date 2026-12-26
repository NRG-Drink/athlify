namespace Athlify.Api.Domain.Images;

/// <summary>Limits of photo uploads. Environment variable prefix: <c>Images__</c>.</summary>
public sealed class ImageOptions
{
    public const string SectionName = "Images";

    /// <summary>Largest accepted upload in bytes (default 20 MiB).</summary>
    public int MaxFileSizeBytes { get; init; } = 20 * 1024 * 1024;

    public bool IsValid()
        => MaxFileSizeBytes > 0;
}
