namespace Athlify.Api.Domain.Wahoo;

/// <summary>Result of disconnecting; <c>Deauthorized</c> is false when Wahoo may still hold the grant.</summary>
public sealed record WahooDisconnectResult(WahooStatus Status, bool Deauthorized);
