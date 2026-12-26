namespace Athlify.Api.Domain.Auth;

public sealed class JwtOptions
{
    public const string SectionName = "Jwt";
    public string Issuer { get; init; } = "Athlify.Api";
    public string Audience { get; init; } = "Athlify.Webclient";
    public string SigningKey { get; init; } = "ReplaceThisWithASecretKeyOfAtLeast32Bytes!";
    /// <summary>Audience of the image cookie, so that it is no access token.</summary>
    public string ImageAudience => Audience + ".images";
    public double LifetimeMinutes { get; init; } = 60;
    public double RefreshTokenLifetimeDays { get; init; } = 7;
    public double ClockSkewSeconds { get; init; } = 30;
}
