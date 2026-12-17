using System.Text;
using Microsoft.Extensions.Options;

namespace Athlify.Api.Domain.Auth;

/// <summary>Rejects a JWT signing key that is too short or still the public default.</summary>
public sealed class JwtOptionsValidator : IValidateOptions<JwtOptions>
{
    /// <summary>Shortest signing key that HMAC SHA-256 accepts.</summary>
    private const int MinSigningKeyBytes = 32;

    public ValidateOptionsResult Validate(string? name, JwtOptions options)
    {
        var signingKey = options.SigningKey ?? string.Empty;
        if (Encoding.UTF8.GetByteCount(signingKey) < MinSigningKeyBytes)
        {
            return Fail($"is shorter than {MinSigningKeyBytes} bytes");
        }

        return signingKey == new JwtOptions().SigningKey
            ? Fail("is still the default key")
            : ValidateOptionsResult.Success;
    }

    private static ValidateOptionsResult Fail(string problem) =>
        ValidateOptionsResult.Fail(
            $"The JWT signing key {problem}. Set Jwt:SigningKey (environment variable Jwt__SigningKey, " +
            "or JWT_SIGNING_KEY for Docker Compose) to a random value, for example from `openssl rand -base64 48`.");
}
