using Microsoft.Extensions.Options;

namespace Athlify.Api.Domain.Wahoo;

/// <summary>The validated <see cref="WahooOptions"/>.</summary>
public sealed class WahooSettings(IOptions<WahooOptions> options, IHostEnvironment environment)
{
    private const int KeyBytes = 32;

    private readonly byte[]? _tokenKey = ReadKey(options.Value.TokenKey);

    /// <summary>True when the local fake answers instead of Wahoo.</summary>
    public bool UsesFake { get; } = options.Value.UseFake && environment.IsDevelopment();

    /// <summary>True when the server can store secrets, so users can set up Wahoo.</summary>
    public bool IsConfigured => _tokenKey is not null;

    public byte[] TokenKey => _tokenKey ?? throw new InvalidOperationException("Wahoo:TokenKey is missing or invalid.");

    private static byte[]? ReadKey(string? base64)
    {
        var buffer = new byte[KeyBytes * 2];
        return base64 is not null && Convert.TryFromBase64String(base64, buffer, out var length) && length == KeyBytes
            ? buffer[..length]
            : null;
    }
}
