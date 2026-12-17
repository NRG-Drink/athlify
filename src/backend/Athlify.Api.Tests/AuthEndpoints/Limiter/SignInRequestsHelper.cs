using System.Net;
using System.Net.Http.Json;

namespace Athlify.Api.Tests.AuthEndpoints.Limiter;

/// <summary>Sends sign-in requests the way a client at a given address would.</summary>
public class SignInRequestsHelper(HttpClient client)
{
    public async Task<HttpResponseMessage> SignInAsync(
        string username,
        string password,
        string address = "198.51.100.1",
        string? forwardedFor = null)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, "/auth/login")
        {
            Content = JsonContent.Create(new { username, password }),
        };
        request.Headers.Add(LimiterFactory.AddressHeader, address);
        if (forwardedFor is not null)
        {
            request.Headers.Add("X-Forwarded-For", forwardedFor);
        }

        return await client.SendAsync(request);
    }

    public async Task<HttpStatusCode[]> FailAsync(
        int times,
        string username = "test",
        string address = "198.51.100.1",
        string? forwardedFor = null)
    {
        var statuses = new List<HttpStatusCode>();
        for (var i = 0; i < times; i++)
        {
            using var response = await SignInAsync(username, "wrong", address, forwardedFor);
            statuses.Add(response.StatusCode);
        }

        return [.. statuses];
    }
}
