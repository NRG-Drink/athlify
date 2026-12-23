namespace Athlify.Api.Domain.Auth;

/// <summary>Request body of <c>POST /auth/setup</c>.</summary>
public sealed record SetupInput(
    string? Token,
    string? Username,
    string? FirstName,
    string? LastName,
    string? Password,
    string? Language);
