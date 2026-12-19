namespace Athlify.Api.Domain.Auth;

/// <summary>Response of <c>GET /auth/setup/status</c>.</summary>
public record SetupStatusResponse(bool Initialized);
