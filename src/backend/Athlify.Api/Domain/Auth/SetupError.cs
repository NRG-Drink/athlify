namespace Athlify.Api.Domain.Auth;

/// <summary>One problem of a setup request; the frontend picks its text by <see cref="Field"/> and <see cref="Code"/>.</summary>
public record SetupError(string Code, string? Field, IReadOnlyDictionary<string, object?>? Values = null);
