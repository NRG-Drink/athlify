namespace Athlify.Api.Domain.Wahoo;

/// <summary>The decrypted client ID and secret of a user's Wahoo developer app.</summary>
public sealed record WahooApp(string ClientId, string ClientSecret);
