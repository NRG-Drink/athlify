using Athlify.Model.Users;

namespace Athlify.Api.Domain.Users;

/// <summary>Changes to a user by an administrator; omitted fields stay unchanged.</summary>
public sealed record UpdateUserInput(
    string? FirstName,
    string? LastName,
    Language? Language,
    UserRole? Role);
