using Microsoft.AspNetCore.WebUtilities;
using System.Globalization;
using System.Net;
using System.Net.Http.Headers;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace Athlify.Api.Domain.Wahoo;

/// <summary><see cref="IWahooApi"/> over HTTP.</summary>
public sealed class HttpWahooApi(HttpClient client) : IWahooApi
{
    public const string BaseAddress = "https://api.wahooligan.com/";
    private const string Scopes = "user_read workouts_read";

    public Uri AuthorizeUrl(string clientId, string redirectUri, string state)
        => new(QueryHelpers.AddQueryString(
            $"{BaseAddress}oauth/authorize",
            new Dictionary<string, string?>
            {
                ["client_id"] = clientId,
                ["redirect_uri"] = redirectUri,
                ["scope"] = Scopes,
                ["response_type"] = "code",
                ["state"] = state,
            }));

    public Task<WahooTokens> ExchangeCodeAsync(
        WahooApp app,
        string redirectUri,
        string code,
        CancellationToken cancellationToken)
        => RequestTokensAsync(
            app,
            new() { ["grant_type"] = "authorization_code", ["code"] = code, ["redirect_uri"] = redirectUri },
            cancellationToken);

    public Task<WahooTokens> RefreshAsync(WahooApp app, string refreshToken, CancellationToken cancellationToken)
        => RequestTokensAsync(
            app,
            new() { ["grant_type"] = "refresh_token", ["refresh_token"] = refreshToken },
            cancellationToken);

    public async Task<long> GetUserIdAsync(string accessToken, CancellationToken cancellationToken)
    {
        var user = await ReadAsync<UserResponse>(Authorized(HttpMethod.Get, "v1/user", accessToken), cancellationToken);
        return user.Id > 0 ? user.Id : throw new WahooApiException(WahooFailure.Unavailable);
    }

    public async Task EnsureWorkoutsReadableAsync(string accessToken, CancellationToken cancellationToken)
    {
        using var response = await SendAsync(
            Authorized(HttpMethod.Get, "v1/workouts?per_page=1", accessToken), cancellationToken);
    }

    public async Task<WahooWorkoutPage> GetWorkoutsAsync(
        string accessToken,
        int page,
        int perPage,
        CancellationToken cancellationToken)
    {
        var response = await ReadAsync<WorkoutListResponse>(
            Authorized(HttpMethod.Get, $"v1/workouts?page={page}&per_page={perPage}", accessToken),
            cancellationToken);
        return response.Workouts is { } workouts
            ? new WahooWorkoutPage(workouts.Select(ToWorkout).ToList(), response.Total)
            : throw new WahooApiException(WahooFailure.Unavailable);
    }

    public async Task DeauthorizeAsync(string accessToken, CancellationToken cancellationToken)
    {
        using var response = await SendAsync(
            Authorized(HttpMethod.Delete, "v1/permissions", accessToken), cancellationToken);
    }

    private WahooWorkout ToWorkout(WorkoutResponse workout)
        => new(
            workout.Id,
            workout.Starts,
            workout.TypeId,
            workout.Name,
            workout.Summary is { } summary
                ? new WahooWorkoutSummary(
                    Number(summary.MovingSeconds),
                    Number(summary.ElapsedSeconds),
                    Number(summary.DistanceMeters),
                    Number(summary.AscentMeters),
                    Number(summary.HeartRateAverage),
                    Number(summary.Tss),
                    summary.TimeZone)
                : null);

    private double? Number(string? text)
        => double.TryParse(text, NumberStyles.Float, CultureInfo.InvariantCulture, out var value) && double.IsFinite(value)
            ? value
            : null;

    private async Task<WahooTokens> RequestTokensAsync(
        WahooApp app,
        Dictionary<string, string> form,
        CancellationToken cancellationToken)
    {
        form["client_id"] = app.ClientId;
        form["client_secret"] = app.ClientSecret;
        var request = new HttpRequestMessage(HttpMethod.Post, "oauth/token") { Content = new FormUrlEncodedContent(form) };
        var tokens = await ReadAsync<TokenResponse>(request, cancellationToken, isTokenRequest: true);
        return tokens is { AccessToken: { Length: > 0 } access, RefreshToken: { Length: > 0 } refresh, ExpiresIn: > 0 }
            ? new WahooTokens(access, refresh, TimeSpan.FromSeconds(tokens.ExpiresIn))
            : throw new WahooApiException(WahooFailure.Unavailable);
    }

    private async Task<T> ReadAsync<T>(HttpRequestMessage request, CancellationToken cancellationToken, bool isTokenRequest = false)
    {
        using var response = await SendAsync(request, cancellationToken, isTokenRequest);
        try
        {
            return await response.Content.ReadFromJsonAsync<T>(cancellationToken)
                ?? throw new WahooApiException(WahooFailure.Unavailable);
        }
        catch (Exception exception) when (exception is JsonException or NotSupportedException)
        {
            throw new WahooApiException(WahooFailure.Unavailable, exception);
        }
    }

    private async Task<HttpResponseMessage> SendAsync(
        HttpRequestMessage request,
        CancellationToken cancellationToken,
        bool isTokenRequest = false)
    {
        HttpResponseMessage response;
        using (request)
        {
            try
            {
                response = await client.SendAsync(request, cancellationToken);
            }
            catch (Exception exception) when (!cancellationToken.IsCancellationRequested
                && exception is HttpRequestException or OperationCanceledException)
            {
                throw new WahooApiException(WahooFailure.Unavailable, exception);
            }
        }

        if (response.IsSuccessStatusCode)
        {
            return response;
        }

        using (response)
        {
            throw new WahooApiException(response.StatusCode switch
            {
                HttpStatusCode.BadRequest when isTokenRequest => WahooFailure.Unauthorized,
                HttpStatusCode.Unauthorized => WahooFailure.Unauthorized,
                HttpStatusCode.Forbidden => WahooFailure.Forbidden,
                HttpStatusCode.TooManyRequests => WahooFailure.RateLimited,
                _ => WahooFailure.Unavailable,
            });
        }
    }

    private HttpRequestMessage Authorized(HttpMethod method, string path, string accessToken)
        => new(method, path) { Headers = { Authorization = new AuthenticationHeaderValue("Bearer", accessToken) } };

    private sealed record UserResponse([property: JsonPropertyName("id")] long Id);

    private sealed record WorkoutListResponse(
        [property: JsonPropertyName("workouts")] IReadOnlyList<WorkoutResponse>? Workouts,
        [property: JsonPropertyName("total")] int Total);

    private sealed record WorkoutResponse(
        [property: JsonPropertyName("id")] long Id,
        [property: JsonPropertyName("starts")] DateTime Starts,
        [property: JsonPropertyName("workout_type_id")] int TypeId,
        [property: JsonPropertyName("name")] string? Name,
        [property: JsonPropertyName("workout_summary")] SummaryResponse? Summary);

    private sealed record SummaryResponse(
        [property: JsonPropertyName("duration_active_accum")] string? MovingSeconds,
        [property: JsonPropertyName("duration_total_accum")] string? ElapsedSeconds,
        [property: JsonPropertyName("distance_accum")] string? DistanceMeters,
        [property: JsonPropertyName("ascent_accum")] string? AscentMeters,
        [property: JsonPropertyName("heart_rate_avg")] string? HeartRateAverage,
        [property: JsonPropertyName("power_bike_tss_last")] string? Tss,
        [property: JsonPropertyName("time_zone")] string? TimeZone);

    private sealed record TokenResponse(
        [property: JsonPropertyName("access_token")] string? AccessToken,
        [property: JsonPropertyName("refresh_token")] string? RefreshToken,
        [property: JsonPropertyName("expires_in")] long ExpiresIn);
}
