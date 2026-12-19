using Athlify.Api.Domain.Users;
using Athlify.Model.Users;
using Microsoft.AspNetCore.Identity;
using System.Security.Cryptography;
using System.Text;

namespace Athlify.Api.Domain.Auth;

public interface IHashService
{
    string HashPassword(string password);

    PasswordVerificationResult VerifyPassword(string password, string? storedHash);

    string HashToken(string token);
}

public class HashService(IPasswordHasher<User> passwordHasher) : IHashService
{
    /// <summary>PBKDF2-HMAC-SHA512 work factor of a password hash, fixed so no deployment can weaken it.</summary>
    public const int PasswordIterationCount = 220_000;

    /// <summary>Verified against when the stored value cannot be checked, so a missing or legacy hash fails no faster than a wrong password.</summary>
    private readonly Lazy<string> _dummyHash = new(() => passwordHasher.HashPassword(new User(), Guid.NewGuid().ToString()));

    public string HashPassword(string password) => passwordHasher.HashPassword(new User(), password);

    public PasswordVerificationResult VerifyPassword(string password, string? storedHash)
    {
        if (string.IsNullOrEmpty(storedHash))
        {
            return RejectAtFullCost(password);
        }

        if (ReadLegacyDigest(storedHash) is { } legacyDigest)
        {
            return MatchesLegacyDigest(password, legacyDigest)
                ? PasswordVerificationResult.SuccessRehashNeeded
                : RejectAtFullCost(password);
        }

        try
        {
            return passwordHasher.VerifyHashedPassword(new User(), storedHash, password);
        }
        catch (FormatException)
        {
            return RejectAtFullCost(password);
        }
    }

    public string HashToken(string rawToken)
    {
        var tokenBytes = Encoding.UTF8.GetBytes(rawToken);
        var tokenHashBytes = SHA256.HashData(tokenBytes);
        var tokenHashHex = Convert.ToHexString(tokenHashBytes);
        return tokenHashHex;
    }

    private PasswordVerificationResult RejectAtFullCost(string password)
    {
        passwordHasher.VerifyHashedPassword(new User(), _dummyHash.Value, password);
        return PasswordVerificationResult.Failed;
    }

    private byte[]? ReadLegacyDigest(string storedHash)
    {
        var buffer = new byte[SHA256.HashSizeInBytes + 1];
        return Convert.TryFromBase64String(storedHash, buffer, out var length) && length == SHA256.HashSizeInBytes
            ? buffer[..length]
            : null;
    }

    private bool MatchesLegacyDigest(string password, byte[] digest)
        => CryptographicOperations.FixedTimeEquals(SHA256.HashData(Encoding.UTF8.GetBytes(password)), digest);
}
