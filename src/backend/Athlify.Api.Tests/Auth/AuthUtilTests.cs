using System.Text.Json;
using TUnit.Assertions.Conditions;

namespace Athlify.Api.Tests.Auth;

[Explicit]
[Category("#Unit")]
[Category("Auth")]
public class AuthUtilTests
{
    [Test]
    [Arguments("http://localhost:5095/auth/login", "admin", "admin")]
    public async Task Login(string url, string username, string password)
    {
        using var client = new HttpClient();

        using var response = await client.PostAsJsonAsync(url, new { username, password });
        var responseText = await response.Content.ReadAsStringAsync();
        if (!response.IsOk())
        {
            Console.WriteLine(response.StatusCode);
            Console.WriteLine(responseText);
            Assert.Fail("Login request failed");
        }

        using var responseDocument = JsonDocument.Parse(responseText);
        var token = responseDocument.RootElement.GetProperty("token").GetString();
        await Assert.That(token is { Length: > 0 }).IsTrue();
        Console.WriteLine("Access Token:");
        Console.WriteLine(token);
    }
}
