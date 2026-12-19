using Athlify.Model.Users;

namespace Athlify.Api.Domain.Users;

public sealed record CreateUserInput(
    string Username,
    string FirstName,
    string LastName,
    Language? Language,
    UserRole? Role,
    string Password);
