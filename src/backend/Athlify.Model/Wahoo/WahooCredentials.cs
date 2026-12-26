using Athlify.Model.Common;

namespace Athlify.Model.Wahoo;

/// <summary>The Wahoo developer app a user registered and entered in Settings.</summary>
public sealed class WahooCredentials : Entity, IOwned
{
    public const int MaxLength = 200;

    public int UserId { get; set; }

    public string ClientId { get; set; } = string.Empty;

    /// <summary>Encrypted client secret; never returned by the API.</summary>
    public string ClientSecret { get; set; } = string.Empty;
}
