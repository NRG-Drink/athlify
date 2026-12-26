using Athlify.Api.Domain.Auth;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;

namespace Athlify.Api.Tests.Auth.Misc;

[Category("#Unit")]
[Category("Auth")]
public sealed class ImageCookieTests
{
    [Test]
    public async Task TheImageCookieReadsImagesAndNothingElse()
    {
        using var factory = new MiscTestFactory();
        using var client = factory.CreateClient();
        using var login = await client.PostAsJsonAsync("/auth/login", new LoginInput("test", "test"));
        var cookie = login.Headers.GetValues("Set-Cookie").Single(value => value.Contains(".image=")).Split(';')[0];
        var token = cookie.Split('=', 2)[1];

        using var anonymous = factory.CreateClient();
        using var image = new HttpRequestMessage(HttpMethod.Get, $"/api/images/{Guid.NewGuid()}");
        image.Headers.Add("Cookie", cookie);
        using var imageResponse = await anonymous.SendAsync(image);
        using var write = new HttpRequestMessage(HttpMethod.Delete, $"/api/bikes/{Guid.NewGuid()}/photo");
        write.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        using var writeResponse = await anonymous.SendAsync(write);

        await Assert.That(imageResponse.StatusCode).IsEqualTo(HttpStatusCode.NotFound);
        await Assert.That(writeResponse.StatusCode).IsEqualTo(HttpStatusCode.Unauthorized);
    }
}
