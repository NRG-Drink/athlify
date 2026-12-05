using Microsoft.AspNetCore.WebUtilities;
using System.Security.Cryptography;
using System.Text;

namespace Athlify.Api.Domain.Wahoo;

/// <summary>The OAuth <c>state</c>: user id, expiry and redirect URI, signed so that only this server can issue it.</summary>
public sealed class WahooStateSigner(WahooSettings settings, TimeProvider timeProvider)
{
    private static readonly TimeSpan Lifetime = TimeSpan.FromMinutes(10);

    public string Create(int userId, string redirectUri)
    {
        var payload = Encoding.UTF8.GetBytes(
            $"{userId}|{(timeProvider.GetUtcNow() + Lifetime).ToUnixTimeSeconds()}|{redirectUri}");
        return $"{WebEncoders.Base64UrlEncode(payload)}.{WebEncoders.Base64UrlEncode(Sign(payload))}";
    }

    public bool TryRead(string state, int userId, out string redirectUri)
    {
        redirectUri = string.Empty;
        var parts = state.Split('.');
        if (parts.Length != 2)
        {
            return false;
        }

        try
        {
            var payload = WebEncoders.Base64UrlDecode(parts[0]);
            if (!CryptographicOperations.FixedTimeEquals(Sign(payload), WebEncoders.Base64UrlDecode(parts[1])))
            {
                return false;
            }

            var values = Encoding.UTF8.GetString(payload).Split('|', 3);
            redirectUri = values[2];
            return int.Parse(values[0]) == userId && long.Parse(values[1]) >= timeProvider.GetUtcNow().ToUnixTimeSeconds();
        }
        catch (FormatException)
        {
            return false;
        }
    }

    private byte[] Sign(byte[] payload)
    {
        var key = HKDF.DeriveKey(HashAlgorithmName.SHA256, settings.EncryptionKey, 32, info: "wahoo-state"u8.ToArray());
        return HMACSHA256.HashData(key, payload);
    }
}
