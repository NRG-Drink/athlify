using Athlify.Api.Domain.Wahoo;
using System.Net;
using System.Text;

namespace Athlify.Api.Tests.Wahoo;

/// <summary>The requests <see cref="HttpWahooApi"/> sends and how it reads the answers.</summary>
[Category("#Unit")]
[Category("Wahoo")]
public class HttpWahooApiTests
{
    private const string Redirect = "http://localhost:5096/settings";

    private static readonly WahooApp App = new("client", "secret");

    [Test]
    public async Task TheAuthorizeUrlAsksForTheReadScopes()
    {
        var url = Api(new StubHandler()).AuthorizeUrl("client", Redirect, "st.ate").AbsoluteUri;

        await Assert.That(url).StartsWith("https://api.wahooligan.com/oauth/authorize?client_id=client");
        await Assert.That(url).Contains("redirect_uri=http%3A%2F%2Flocalhost%3A5096%2Fsettings");
        await Assert.That(url).Contains("scope=user_read%20workouts_read");
        await Assert.That(url).Contains("response_type=code");
        await Assert.That(url).Contains("state=st.ate");
        await Assert.That(url).DoesNotContain("secret");
    }

    [Test]
    public async Task TokenRequestsSendTheSecretInTheBodyOnly()
    {
        var handler = new StubHandler(body: """{"access_token":"a","refresh_token":"r","expires_in":7200}""");

        var tokens = await Api(handler).ExchangeCodeAsync(App, Redirect, "code", CancellationToken.None);

        await Assert.That(tokens).IsEqualTo(new WahooTokens("a", "r", TimeSpan.FromHours(2)));
        await Assert.That(handler.Url).IsEqualTo("https://api.wahooligan.com/oauth/token");
        await Assert.That(handler.Body).Contains("client_secret=secret");
        await Assert.That(handler.Body).Contains("grant_type=authorization_code");
        await Assert.That(handler.Body).Contains("code=code");
    }

    [Test]
    public async Task TheUserIdIsReadWithABearerToken()
    {
        var handler = new StubHandler(body: """{"id":60462,"first":"Bob","weight":"80.0"}""");

        var id = await Api(handler).GetUserIdAsync("token", CancellationToken.None);

        await Assert.That(id).IsEqualTo(60462);
        await Assert.That(handler.Url).IsEqualTo("https://api.wahooligan.com/v1/user");
        await Assert.That(handler.Authorization).IsEqualTo("Bearer token");
    }

    [Test]
    public async Task DeauthorizingDeletesThePermissions()
    {
        var handler = new StubHandler();

        await Api(handler).DeauthorizeAsync("token", CancellationToken.None);

        await Assert.That(handler.Method).IsEqualTo(HttpMethod.Delete);
        await Assert.That(handler.Url).IsEqualTo("https://api.wahooligan.com/v1/permissions");
        await Assert.That(handler.ResponseDisposed).IsTrue();
    }

    [Test]
    public async Task CheckingWorkoutAccessDisposesTheResponse()
    {
        var handler = new StubHandler();

        await Api(handler).EnsureWorkoutsReadableAsync("token", CancellationToken.None);

        await Assert.That(handler.ResponseDisposed).IsTrue();
    }

    [Test]
    public async Task AForbiddenWorkoutListMeansNoAccess()
    {
        var exception = await Assert.ThrowsAsync<WahooApiException>(
            () => Api(new StubHandler(HttpStatusCode.Forbidden))
                .EnsureWorkoutsReadableAsync("token", CancellationToken.None));

        await Assert.That(exception!.Failure).IsEqualTo(WahooFailure.Forbidden);
    }

    [Test]
    [Arguments(HttpStatusCode.Unauthorized, WahooFailure.Unauthorized)]
    [Arguments(HttpStatusCode.Forbidden, WahooFailure.Forbidden)]
    [Arguments(HttpStatusCode.TooManyRequests, WahooFailure.RateLimited)]
    [Arguments(HttpStatusCode.BadRequest, WahooFailure.Unavailable)]
    [Arguments(HttpStatusCode.UnprocessableEntity, WahooFailure.Unavailable)]
    [Arguments(HttpStatusCode.ServiceUnavailable, WahooFailure.Unavailable)]
    public async Task ErrorStatusesBecomeFailures(HttpStatusCode status, WahooFailure failure)
    {
        var exception = await Assert.ThrowsAsync<WahooApiException>(
            () => Api(new StubHandler(status)).GetUserIdAsync("token", CancellationToken.None));

        await Assert.That(exception!.Failure).IsEqualTo(failure);
    }

    [Test]
    public async Task WorkoutsAreReadPageByPageWithDecimalStrings()
    {
        var handler = new StubHandler(body: """
            {"total":2,"page":1,"per_page":100,"workouts":[
              {"id":7,"starts":"2026-06-20T08:00:00.000Z","workout_type_id":0,"name":"Ride",
               "workout_summary":{"duration_active_accum":"3600.5","duration_total_accum":"4000.00",
                 "distance_accum":"24909.71","ascent_accum":"450.00","heart_rate_avg":"142.00",
                 "power_bike_tss_last":"68.40","time_zone":"Europe/Zurich"}},
              {"id":8,"starts":"2026-06-21T08:00:00.000Z","workout_type_id":0,"name":null,"workout_summary":null}
            ]}
            """);

        var page = await Api(handler).GetWorkoutsAsync("token", 2, 100, CancellationToken.None);

        await Assert.That(handler.Url).IsEqualTo("https://api.wahooligan.com/v1/workouts?page=2&per_page=100");
        await Assert.That(handler.Authorization).IsEqualTo("Bearer token");
        await Assert.That(handler.ResponseDisposed).IsTrue();
        await Assert.That(page.Total).IsEqualTo(2);
        await Assert.That(page.Workouts[0].Starts.ToUniversalTime()).IsEqualTo(new DateTime(2026, 6, 20, 8, 0, 0, DateTimeKind.Utc));
        await Assert.That(page.Workouts[0].Summary)
            .IsEqualTo(new WahooWorkoutSummary(3600.5, 4000, 24909.71, 450, 142, 68.4, "Europe/Zurich"));
        await Assert.That(page.Workouts[1].Summary).IsNull();
    }

    [Test]
    public async Task ARejectedGrantIsUnauthorized()
    {
        var exception = await Assert.ThrowsAsync<WahooApiException>(
            () => Api(new StubHandler(HttpStatusCode.BadRequest)).RefreshAsync(App, "old", CancellationToken.None));

        await Assert.That(exception!.Failure).IsEqualTo(WahooFailure.Unauthorized);
    }

    [Test]
    public async Task TimeoutsAndUnreadableAnswersAreUnavailable()
    {
        var timedOut = await Assert.ThrowsAsync<WahooApiException>(
            () => Api(new StubHandler(failure: new TaskCanceledException())).GetUserIdAsync("token", CancellationToken.None));
        var unreadable = await Assert.ThrowsAsync<WahooApiException>(
            () => Api(new StubHandler(body: "<html>")).GetUserIdAsync("token", CancellationToken.None));

        await Assert.That(timedOut!.Failure).IsEqualTo(WahooFailure.Unavailable);
        await Assert.That(unreadable!.Failure).IsEqualTo(WahooFailure.Unavailable);
    }

    private static HttpWahooApi Api(StubHandler handler)
        => new(new HttpClient(handler) { BaseAddress = new Uri(HttpWahooApi.BaseAddress) });

    private sealed class StubHandler(
        HttpStatusCode status = HttpStatusCode.OK,
        string body = "{}",
        Exception? failure = null) : HttpMessageHandler
    {
        public HttpMethod? Method { get; private set; }
        public string? Url { get; private set; }
        public string? Authorization { get; private set; }
        public string Body { get; private set; } = string.Empty;
        public bool ResponseDisposed { get; private set; }

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Method = request.Method;
            Url = request.RequestUri!.AbsoluteUri;
            Authorization = request.Headers.Authorization?.ToString();
            Body = request.Content is null ? string.Empty : await request.Content.ReadAsStringAsync(cancellationToken);
            return failure is null
                ? new HttpResponseMessage(status)
                {
                    Content = new TrackingContent(body, () => ResponseDisposed = true),
                }
                : throw failure;
        }
    }

    private sealed class TrackingContent(string body, Action onDispose)
        : StringContent(body, Encoding.UTF8, "application/json")
    {
        protected override void Dispose(bool disposing)
        {
            if (disposing)
            {
                onDispose();
            }

            base.Dispose(disposing);
        }
    }
}
