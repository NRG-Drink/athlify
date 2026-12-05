using Microsoft.Extensions.Options;

namespace Athlify.Api.Domain.Wahoo;

/// <summary>The validated <see cref="WahooOptions"/>.</summary>
public sealed class WahooSettings(IOptions<WahooOptions> options)
{
    private const int KeyBytes = 32;

    private readonly byte[]? _encryptionKey = ReadKey(options.Value.EncryptionKey);

    /// <summary>True when the server can store secrets, so users can set up Wahoo.</summary>
    public bool IsConfigured => _encryptionKey is not null;

    public byte[] EncryptionKey => _encryptionKey ?? throw new InvalidOperationException("Wahoo:EncryptionKey is missing or invalid.");

    private static byte[]? ReadKey(string? base64)
    {
        var buffer = new byte[KeyBytes * 2];
        return base64 is not null && Convert.TryFromBase64String(base64, buffer, out var length) && length == KeyBytes
            ? buffer[..length]
            : null;
    }
}
