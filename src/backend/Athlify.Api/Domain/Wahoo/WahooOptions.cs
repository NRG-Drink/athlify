namespace Athlify.Api.Domain.Wahoo;

/// <summary>
/// Server settings of the Wahoo connection (section <c>Wahoo</c>). The client ID and secret are not among them:
/// every user enters their own in Settings.
/// </summary>
public class WahooOptions
{
    public const string SectionName = "Wahoo";

    /// <summary>Base64 of 32 random bytes; encrypts stored secrets and tokens and signs the connect state.</summary>
    public string? TokenKey { get; set; }

    /// <summary>Replaces Wahoo with a local fake; honored in Development only.</summary>
    public bool UseFake { get; set; }
}
