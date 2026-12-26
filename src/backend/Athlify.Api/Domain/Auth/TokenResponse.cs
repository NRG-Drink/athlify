namespace Athlify.Api.Domain.Auth;

public sealed record TokenResponse(string Token, DateTimeOffset ExpiresAt);
