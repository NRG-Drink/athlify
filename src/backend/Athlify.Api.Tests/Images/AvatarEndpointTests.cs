using Athlify.Api.Domain.Auth;
using Athlify.Model.Users;
using Microsoft.Extensions.DependencyInjection;
using System.Net;
using System.Net.Http.Headers;
using System.Text.Json;

namespace Athlify.Api.Tests.Images;

[Category("#Unit")]
[Category("Domain")]
public class AvatarEndpointTests : WebApiTestBase
{
    private const string AvatarUrl = "/api/users/me/avatar";

    private readonly GraphQl _graphQl = new();
    private readonly DomainGraphQl _domainGraphQl = new();
    private readonly TestPhotos _photos = new();

    [Test]
    public async Task TheOwnAvatarCanBeStoredReadAndRemoved()
    {
        using var client = await CreateUserClientAsync();
        using var browser = await CreateImageClientAsync("luca@example.com");

        using var upload = await PutAsync(client, AvatarUrl);
        var avatarId = await GetOwnAvatarIdAsync(client);
        using var read = await browser.GetAsync($"/api/images/{avatarId}?size=thumb");
        using var delete = await client.DeleteAsync(AvatarUrl);
        var idAfterDelete = await GetOwnAvatarIdAsync(client);

        await Assert.That(upload.StatusCode).IsEqualTo(HttpStatusCode.NoContent);
        await Assert.That(read.StatusCode).IsEqualTo(HttpStatusCode.OK);
        await Assert.That(delete.StatusCode).IsEqualTo(HttpStatusCode.NoContent);
        await Assert.That(idAfterDelete).IsNull();
    }

    [Test]
    public async Task AnAdministratorSeesAvatarsOfOthers()
    {
        using var admin = await CreateUserClientAsync("admin@example.com", UserRole.Admin);
        using var owner = await CreateUserClientAsync("owner@example.com");
        using var adminBrowser = await CreateImageClientAsync("admin@example.com");
        using var upload = await PutAsync(owner, AvatarUrl);

        var result = await _graphQl.DataAsync(admin, "query { users { username avatarId } }");
        var avatarId = result.GetProperty("users").EnumerateArray()
            .Single(user => user.GetProperty("username").GetString() == "owner@example.com")
            .GetProperty("avatarId").GetString();
        using var read = await adminBrowser.GetAsync($"/api/images/{avatarId}");

        await Assert.That(avatarId).IsNotNull();
        await Assert.That(read.StatusCode).IsEqualTo(HttpStatusCode.OK);
    }

    [Test]
    public async Task OtherUsersCannotReadAnAvatar()
    {
        using var owner = await CreateUserClientAsync("owner@example.com");
        await CreateUserClientAsync("other@example.com");
        using var otherBrowser = await CreateImageClientAsync("other@example.com");
        using var upload = await PutAsync(owner, AvatarUrl);
        var avatarId = await GetOwnAvatarIdAsync(owner);

        using var read = await otherBrowser.GetAsync($"/api/images/{avatarId}");

        await Assert.That(read.StatusCode).IsEqualTo(HttpStatusCode.NotFound);
    }

    [Test]
    public async Task AnAdministratorCannotReadThePhotoOfAnothersBike()
    {
        await CreateUserClientAsync("admin@example.com", UserRole.Admin);
        using var owner = await CreateUserClientAsync("owner@example.com");
        using var adminBrowser = await CreateImageClientAsync("admin@example.com");
        var bike = await _domainGraphQl.CreateBikeAsync(owner);
        using var upload = await PutAsync(owner, $"/api/bikes/{bike.GetProperty("uid").GetGuid():D}/photo");
        var result = await _graphQl.DataAsync(owner, "query { bikes { nodes { photoId } } }");
        var photoId = result.GetProperty("bikes").GetProperty("nodes")[0].GetProperty("photoId").GetString();

        using var read = await adminBrowser.GetAsync($"/api/images/{photoId}");

        await Assert.That(upload.StatusCode).IsEqualTo(HttpStatusCode.NoContent);
        await Assert.That(read.StatusCode).IsEqualTo(HttpStatusCode.NotFound);
    }

    private async Task<string?> GetOwnAvatarIdAsync(HttpClient client)
    {
        var result = await _graphQl.DataAsync(client, "query { me { avatarId } }");
        return result.GetProperty("me").GetProperty("avatarId").GetString();
    }

    private async Task<HttpResponseMessage> PutAsync(HttpClient client, string url)
    {
        using var content = new ByteArrayContent(_photos.Create());
        content.Headers.ContentType = new MediaTypeHeaderValue("image/png");
        return await client.PutAsync(url, content);
    }

    private async Task<HttpClient> CreateImageClientAsync(string username)
    {
        var user = await GetUserAsync(username);
        await using var scope = Factory.Services.CreateAsyncScope();
        var token = scope.ServiceProvider.GetRequiredService<TokenService>().GenerateImageToken(user);
        var cookieName = scope.ServiceProvider.GetRequiredService<CookieService>().ImageCookieName;
        var client = Factory.CreateClient();
        client.DefaultRequestHeaders.Add("Cookie", $"{cookieName}={token.Token}");
        return client;
    }
}
