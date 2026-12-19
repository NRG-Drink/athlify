namespace Athlify.Api.Domain.Common;

/// <summary>A validated image body: its content type and its bytes.</summary>
public sealed record PhotoUpload(string ContentType, byte[] Data);
