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

        if (signingKey == new JwtOptions().SigningKey)
        {
            return Fail("is still the default key");
        }

        return HasValidSettings(options)
            ? ValidateOptionsResult.Success
            : ValidateOptionsResult.Fail(
                "Jwt: Issuer and Audience must not be empty, LifetimeMinutes and RefreshTokenLifetimeDays must be " +
                "greater than 0 and ClockSkewSeconds must not be negative.");
    }

    private static bool HasValidSettings(JwtOptions options)
        => !string.IsNullOrWhiteSpace(options.Issuer)
            && !string.IsNullOrWhiteSpace(options.Audience)
            && options.LifetimeMinutes > 0
            && options.RefreshTokenLifetimeDays > 0
            && options.ClockSkewSeconds >= 0;

    private static ValidateOptionsResult Fail(string problem) =>
        ValidateOptionsResult.Fail(
            $"The JWT signing key {problem}. Set Jwt:SigningKey (environment variable Jwt__SigningKey, " +
            "or JWT_SIGNING_KEY for Docker Compose) to a random value, for example from `openssl rand -base64 48`.");
}
