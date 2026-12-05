using System.Security.Cryptography;
using System.Text;

namespace Athlify.Api.Domain.Wahoo;

/// <summary>AES-GCM encryption of stored tokens, as base64 of nonce, tag and ciphertext.</summary>
public sealed class WahooTokenCipher(WahooSettings settings)
{
    private const int NonceBytes = 12;
    private const int TagBytes = 16;

    public string Encrypt(string token)
    {
        var plain = Encoding.UTF8.GetBytes(token);
        var payload = new byte[NonceBytes + TagBytes + plain.Length];
        var nonce = payload.AsSpan(0, NonceBytes);
        RandomNumberGenerator.Fill(nonce);
        using var aes = new AesGcm(settings.EncryptionKey, TagBytes);
        aes.Encrypt(nonce, plain, payload.AsSpan(NonceBytes + TagBytes), payload.AsSpan(NonceBytes, TagBytes));
        return Convert.ToBase64String(payload);
    }

    public string Decrypt(string encrypted)
    {
        try
        {
            var payload = Convert.FromBase64String(encrypted);
            var plain = new byte[payload.Length - NonceBytes - TagBytes];
            using var aes = new AesGcm(settings.EncryptionKey, TagBytes);
            aes.Decrypt(
                payload.AsSpan(0, NonceBytes),
                payload.AsSpan(NonceBytes + TagBytes),
                payload.AsSpan(NonceBytes, TagBytes),
                plain);
            return Encoding.UTF8.GetString(plain);
        }
        catch (Exception exception) when (exception is CryptographicException or FormatException or ArgumentException or OverflowException)
        {
            throw new WahooApiException(WahooFailure.TokenUnreadable, exception);
        }
    }
}
