namespace Athlify.Api.Domain.Images;

/// <summary>A validated image body: its content type and its bytes.</summary>
public sealed record ImageUpload(string ContentType, byte[] Data);
