namespace Athlify.Api.Domain.Auth;

/// <summary>One problem of a setup request.</summary>
public sealed record SetupError(string Code, string? Field, IReadOnlyDictionary<string, object?>? Values = null);
