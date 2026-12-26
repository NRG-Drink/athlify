namespace Athlify.Api.Domain.Wahoo;

/// <summary>A token pair as Wahoo issues it.</summary>
public sealed record WahooTokens(string AccessToken, string RefreshToken, TimeSpan Lifetime);
