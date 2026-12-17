using Athlify.Api.Domain.Auth;
using Athlify.Api.Domain.Users;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;
using Athlify.Model.Users;

namespace Athlify.Api.Tests;

public class HashServiceTests
{
    /// <summary>What previous releases stored for the password <c>secret</c>: Base64 of its unsalted SHA-256.</summary>
    public const string LegacyHashOfSecret = "K7gNU3sdo+OL0wNhqoVWhr3g6s1xYv72ol/pe/Unols=";

    private readonly TestHashService _hashService = new();

    [Test]
    public async Task HashPasswordSaltsEveryHash()
    {
        var first = _hashService.HashPassword("secret");
        var second = _hashService.HashPassword("secret");

        await Assert.That(first).IsNotEqualTo(second);
    }

    [Test]
    public async Task VerifyPasswordAcceptsTheHashedPassword()
    {
        var hash = _hashService.HashPassword("secret");

        await Assert.That(_hashService.VerifyPassword("secret", hash)).IsEqualTo(PasswordVerificationResult.Success);
    }

    [Test]
    [Arguments("Secret")]
    [Arguments("another")]
    public async Task VerifyPasswordRejectsAnotherPassword(string password)
    {
        var hash = _hashService.HashPassword("secret");

        await Assert.That(_hashService.VerifyPassword(password, hash)).IsEqualTo(PasswordVerificationResult.Failed);
    }

    [Test]
    public async Task VerifyPasswordAsksToRehashALegacyHash()
    {
        await Assert.That(_hashService.VerifyPassword("secret", LegacyHashOfSecret))
            .IsEqualTo(PasswordVerificationResult.SuccessRehashNeeded);
    }

    [Test]
    public async Task VerifyPasswordRejectsAnotherPasswordForALegacyHash()
    {
        await Assert.That(_hashService.VerifyPassword("Secret", LegacyHashOfSecret))
            .IsEqualTo(PasswordVerificationResult.Failed);
    }

    [Test]
    public async Task VerifyPasswordAsksToRehashALowerWorkFactor()
    {
        var hash = CreateWeakHasher().HashPassword(new User(), "secret");

        await Assert.That(_hashService.VerifyPassword("secret", hash))
            .IsEqualTo(PasswordVerificationResult.SuccessRehashNeeded);
    }

    [Test]
    [Arguments(null)]
    [Arguments("")]
    [Arguments("x")]
    [Arguments("not Base64 !!")]
    [Arguments("AQ==")]
    public async Task VerifyPasswordRejectsAMissingOrMalformedHash(string? storedHash)
    {
        await Assert.That(_hashService.VerifyPassword("secret", storedHash)).IsEqualTo(PasswordVerificationResult.Failed);
    }

    [Test]
    [Arguments(null)]
    [Arguments("x")]
    [Arguments(LegacyHashOfSecret)]
    public async Task ARejectedPasswordCostsOneKeyDerivation(string? storedHash)
    {
        var hasher = new CountingPasswordHasher(CreateWeakHasher());
        var hashService = new HashService(hasher);

        hashService.VerifyPassword("wrong", storedHash);

        await Assert.That(hasher.CompletedVerifications).IsEqualTo(1);
    }

    [Test]
    public async Task ARejectedPasswordOfACurrentHashCostsOneKeyDerivation()
    {
        var hasher = new CountingPasswordHasher(CreateWeakHasher());
        var hashService = new HashService(hasher);
        var hash = hashService.HashPassword("secret");

        hashService.VerifyPassword("wrong", hash);

        await Assert.That(hasher.CompletedVerifications).IsEqualTo(1);
    }

    [Test]
    public async Task TheStandInHashIsCreatedOnce()
    {
        var hasher = new CountingPasswordHasher(CreateWeakHasher());
        var hashService = new HashService(hasher);

        hashService.VerifyPassword("first", null);
        hashService.VerifyPassword("second", null);

        await Assert.That(hasher.Hashes).IsEqualTo(1);
    }

    private PasswordHasher<User> CreateWeakHasher() =>
        new(Options.Create(new PasswordHasherOptions { IterationCount = 1_000 }));

    private sealed class CountingPasswordHasher(PasswordHasher<User> inner) : IPasswordHasher<User>
    {
        /// <summary>Verifications that ran to a result; one that throws on a malformed hash derives no key.</summary>
        public int CompletedVerifications { get; private set; }

        /// <summary>Hashes created.</summary>
        public int Hashes { get; private set; }

        public string HashPassword(User user, string password)
        {
            Hashes++;
            return inner.HashPassword(user, password);
        }

        public PasswordVerificationResult VerifyHashedPassword(User user, string hashedPassword, string providedPassword)
        {
            var result = inner.VerifyHashedPassword(user, hashedPassword, providedPassword);
            CompletedVerifications++;
            return result;
        }
    }
}
