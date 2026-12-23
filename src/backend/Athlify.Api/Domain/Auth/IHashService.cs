using Microsoft.AspNetCore.Identity;

namespace Athlify.Api.Domain.Auth;

public interface IHashService
{
    string HashPassword(string password);

    PasswordVerificationResult VerifyPassword(string password, string? storedHash);

    string HashToken(string token);
}
