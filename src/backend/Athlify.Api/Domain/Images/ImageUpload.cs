namespace Athlify.Api.Domain.Images;

/// <summary>A checked image body that is not decoded yet.</summary>
public sealed record ImageUpload(byte[] Data);
