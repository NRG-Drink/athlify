namespace Athlify.Api.Domain.Wahoo;

/// <summary>The part of the Wahoo Cloud API that Athlify uses.</summary>
public interface IWahooApi
{
    Uri AuthorizeUrl(string clientId, string redirectUri, string state);
    Task<WahooTokens> ExchangeCodeAsync(WahooApp app, string redirectUri, string code, CancellationToken cancellationToken);
    Task<WahooTokens> RefreshAsync(WahooApp app, string refreshToken, CancellationToken cancellationToken);
    Task<long> GetUserIdAsync(string accessToken, CancellationToken cancellationToken);
    Task EnsureWorkoutsReadableAsync(string accessToken, CancellationToken cancellationToken);
    Task<WahooWorkoutPage> GetWorkoutsAsync(string accessToken, int page, int perPage, CancellationToken cancellationToken);
    Task DeauthorizeAsync(string accessToken, CancellationToken cancellationToken);
}
