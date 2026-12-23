using Athlify.Model.Users;

namespace Athlify.Api.Domain.Auth;

/// <summary>The new refresh token of a rotated session and the user it belongs to.</summary>
public sealed record RotatedSession(TokenResponse RefreshToken, User User);
