namespace Athlify.Api.Domain.Wahoo;

/// <summary>Server settings of the Wahoo connection.</summary>
public sealed class WahooOptions
{
    public const string SectionName = "Wahoo";

    /// <summary>Base64 of 32 random bytes; encrypts stored secrets and tokens and signs the connect state.</summary>
    public string? EncryptionKey { get; set; }
}
