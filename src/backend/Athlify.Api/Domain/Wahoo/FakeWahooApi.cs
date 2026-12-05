using Microsoft.AspNetCore.WebUtilities;
using System.Buffers.Binary;
using System.Security.Cryptography;
using System.Text;

namespace Athlify.Api.Domain.Wahoo;

/// <summary>
/// Local stand-in for Wahoo in Development: consent is given at once by redirecting straight back to the app.
/// </summary>
public sealed class FakeWahooApi : IWahooApi
{
    private const string TokenPrefix = "fake:";

    public Uri AuthorizeUrl(string clientId, string redirectUri, string state) => new(QueryHelpers.AddQueryString(
        redirectUri,
        new Dictionary<string, string?> { ["code"] = state.Split('.')[0], ["state"] = state }));

    public Task<WahooTokens> ExchangeCodeAsync(
        WahooApp app,
        string redirectUri,
        string code,
        CancellationToken cancellationToken) =>
        Task.FromResult(Tokens(code));

    public Task<WahooTokens> RefreshAsync(WahooApp app, string refreshToken, CancellationToken cancellationToken) =>
        Task.FromResult(Tokens(refreshToken[TokenPrefix.Length..]));

    public Task<long> GetUserIdAsync(string accessToken, CancellationToken cancellationToken) =>
        Task.FromResult((long)BinaryPrimitives.ReadUInt32BigEndian(SHA256.HashData(Encoding.UTF8.GetBytes(accessToken))));

    public Task EnsureWorkoutsReadableAsync(string accessToken, CancellationToken cancellationToken) => Task.CompletedTask;

    public Task DeauthorizeAsync(string accessToken, CancellationToken cancellationToken) => Task.CompletedTask;

    private WahooTokens Tokens(string code) => new(TokenPrefix + code, TokenPrefix + code, TimeSpan.FromHours(2));
}
