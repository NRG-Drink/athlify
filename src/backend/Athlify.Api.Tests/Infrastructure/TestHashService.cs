using Athlify.Api.Domain.Auth;
using Athlify.Model.Users;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;

namespace Athlify.Api.Tests.Infrastructure;

/// <summary>The production hash service with its work factor, for tests that have no service provider.</summary>
public sealed class TestHashService : IHashService
{
    private readonly HashService _hashService = new(new PasswordHasher<User>(
        Options.Create(new PasswordHasherOptions { IterationCount = HashService.PasswordIterationCount })));

    public string HashPassword(string password) => _hashService.HashPassword(password);

    public PasswordVerificationResult VerifyPassword(string password, string? storedHash)
        => _hashService.VerifyPassword(password, storedHash);

    public string HashToken(string token) => _hashService.HashToken(token);
}
