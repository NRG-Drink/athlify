using Athlify.Api.Domain.Auth;
using Athlify.Api.Domain.Images;
using Athlify.Model.Database;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using SkiaSharp;
using System.Net;
using System.Net.Http.Headers;
using System.Text.Json;
using static Athlify.Api.Tests.Infrastructure.DomainGraphQl;

namespace Athlify.Api.Tests.Images;

[Category("#Unit")]
[Category("Domain")]
public class PhotoEndpointTests : WebApiTestBase
{
    private const int MaxFileSizeBytes = 20 * 1024 * 1024;
    private const string Png = "image/png";

    private readonly GraphQl _graphQl = new();
    private readonly DomainGraphQl _domainGraphQl = new();
    private readonly TestPhotos _photos = new();

    [Test]
    [Arguments(ImageOwnerKind.Bike)]
    [Arguments(ImageOwnerKind.Gadget)]
    public async Task APhotoCanBeStoredReadReplacedAndRemoved(ImageOwnerKind kind)
    {
        using var client = await CreateUserClientAsync();
        using var browser = await CreateImageClientAsync("luca@example.com");
        var uid = await CreateOwnerAsync(client, kind);

        using var upload = await PutPhotoAsync(client, kind, uid, _photos.Create());
        var firstId = await GetPhotoIdAsync(client, kind);
        using var read = await browser.GetAsync($"/api/images/{firstId}");
        using var thumb = await browser.GetAsync($"/api/images/{firstId}?size=thumb");
        using var unknownSize = await browser.GetAsync($"/api/images/{firstId}?size=huge");
        using var replacement = await PutPhotoAsync(client, kind, uid, _photos.Create(color: SKColors.Coral));
        var secondId = await GetPhotoIdAsync(client, kind);
        using var readReplaced = await browser.GetAsync($"/api/images/{firstId}");
        using var delete = await client.DeleteAsync(PhotoUrl(kind, uid));
        using var repeatedDelete = await client.DeleteAsync(PhotoUrl(kind, uid));
        var idAfterDelete = await GetPhotoIdAsync(client, kind);
        var variantsAfterDelete = await CountVariantsAsync();

        await Assert.That(upload.StatusCode).IsEqualTo(HttpStatusCode.NoContent);
        await Assert.That(read.StatusCode).IsEqualTo(HttpStatusCode.OK);
        await Assert.That(read.Content.Headers.ContentType?.MediaType).IsEqualTo("image/webp");
        await Assert.That(read.Headers.CacheControl?.ToString()).Contains("private");
        await Assert.That(read.Headers.CacheControl?.ToString()).Contains("immutable");
        await Assert.That(read.Headers.GetValues("X-Content-Type-Options").Single()).IsEqualTo("nosniff");
        await Assert.That(thumb.StatusCode).IsEqualTo(HttpStatusCode.OK);
        await Assert.That(unknownSize.StatusCode).IsEqualTo(HttpStatusCode.BadRequest);
        await Assert.That(replacement.StatusCode).IsEqualTo(HttpStatusCode.NoContent);
        await Assert.That(secondId).IsNotEqualTo(firstId);
        await Assert.That(readReplaced.StatusCode).IsEqualTo(HttpStatusCode.NotFound);
        await Assert.That(delete.StatusCode).IsEqualTo(HttpStatusCode.NoContent);
        await Assert.That(repeatedDelete.StatusCode).IsEqualTo(HttpStatusCode.NoContent);
        await Assert.That(idAfterDelete).IsNull();
        await Assert.That(variantsAfterDelete).IsEqualTo(0);
    }

    [Test]
    public async Task TheImageRouteAcceptsOnlyTheImageCookie()
    {
        using var client = await CreateUserClientAsync();

        using var response = await client.GetAsync($"/api/images/{Guid.NewGuid()}");

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.Unauthorized);
    }

    [Test]
    public async Task ForeignAndUnknownImagesReturnTheSameNotFoundResponse()
    {
        using var owner = await CreateUserClientAsync("owner@example.com");
        await CreateUserClientAsync("other@example.com");
        using var otherBrowser = await CreateImageClientAsync("other@example.com");
        var uid = await CreateOwnerAsync(owner, ImageOwnerKind.Bike);
        using var upload = await PutPhotoAsync(owner, ImageOwnerKind.Bike, uid, _photos.Create());
        var photoId = await GetPhotoIdAsync(owner, ImageOwnerKind.Bike);

        using var foreign = await otherBrowser.GetAsync($"/api/images/{photoId}");
        using var unknown = await otherBrowser.GetAsync($"/api/images/{Guid.NewGuid()}");

        await Assert.That(foreign.StatusCode).IsEqualTo(HttpStatusCode.NotFound);
        await Assert.That(unknown.StatusCode).IsEqualTo(HttpStatusCode.NotFound);
    }

    [Test]
    [Arguments(ImageOwnerKind.Bike)]
    [Arguments(ImageOwnerKind.Gadget)]
    public async Task AForeignOwnerCannotBeChanged(ImageOwnerKind kind)
    {
        using var owner = await CreateUserClientAsync("owner@example.com");
        using var other = await CreateUserClientAsync("other@example.com");
        var uid = await CreateOwnerAsync(owner, kind);

        using var upload = await PutPhotoAsync(other, kind, uid, _photos.Create());
        using var delete = await other.DeleteAsync(PhotoUrl(kind, uid));

        await Assert.That(upload.StatusCode).IsEqualTo(HttpStatusCode.NotFound);
        await Assert.That(delete.StatusCode).IsEqualTo(HttpStatusCode.NotFound);
    }

    [Test]
    public async Task UnsupportedMismatchedAndInvalidImagesAreRejected()
    {
        using var client = await CreateUserClientAsync();
        var uid = await CreateOwnerAsync(client, ImageOwnerKind.Bike);

        using var unsupported = await PutPhotoAsync(client, ImageOwnerKind.Bike, uid, "<svg/>"u8.ToArray(), "image/svg+xml");
        using var mismatch = await PutPhotoAsync(client, ImageOwnerKind.Bike, uid, _photos.Create(), "image/jpeg");
        using var invalid = await PutPhotoAsync(client, ImageOwnerKind.Bike, uid, "not an image"u8.ToArray());

        await AssertPhotoErrorAsync(unsupported, HttpStatusCode.UnsupportedMediaType, "PHOTO_UNSUPPORTED_TYPE");
        await AssertPhotoErrorAsync(mismatch, HttpStatusCode.BadRequest, "PHOTO_CONTENT_TYPE_MISMATCH");
        await AssertPhotoErrorAsync(invalid, HttpStatusCode.BadRequest, "PHOTO_INVALID_IMAGE");
    }

    [Test]
    public async Task TheFileSizeLimitIsEnforced()
    {
        using var client = await CreateUserClientAsync();
        var uid = await CreateOwnerAsync(client, ImageOwnerKind.Bike);
        var atLimit = new byte[MaxFileSizeBytes];
        _photos.Create().CopyTo(atLimit, 0);

        using var accepted = await PutPhotoAsync(client, ImageOwnerKind.Bike, uid, atLimit);
        using var rejected = await PutPhotoAsync(client, ImageOwnerKind.Bike, uid, new byte[MaxFileSizeBytes + 1]);

        await Assert.That(accepted.StatusCode).IsEqualTo(HttpStatusCode.NoContent);
        await AssertPhotoErrorAsync(rejected, HttpStatusCode.RequestEntityTooLarge, "PHOTO_TOO_LARGE");
    }

    [Test]
    [Arguments(10_001, 1)]
    [Arguments(4_001, 4_000)]
    public async Task ExcessiveImageDimensionsAreRejected(int width, int height)
    {
        using var client = await CreateUserClientAsync();
        var uid = await CreateOwnerAsync(client, ImageOwnerKind.Bike);

        using var response = await PutPhotoAsync(
            client,
            ImageOwnerKind.Bike,
            uid,
            _photos.Create(width: width, height: height));

        await AssertPhotoErrorAsync(response, HttpStatusCode.RequestEntityTooLarge, "PHOTO_TOO_LARGE_DIMENSIONS");
    }

    [Test]
    [Arguments(ImageOwnerKind.Bike)]
    [Arguments(ImageOwnerKind.Gadget)]
    public async Task DeletingTheOwnerRemovesItsPhoto(ImageOwnerKind kind)
    {
        using var client = await CreateUserClientAsync();
        var uid = await CreateOwnerAsync(client, kind);
        using var upload = await PutPhotoAsync(client, kind, uid, _photos.Create());
        var listed = await ListOwnersAsync(client, kind);

        await _graphQl.DataAsync(
            client,
            kind == ImageOwnerKind.Bike ? DeleteBikeMutation : DeleteGadgetMutation,
            new { id = listed.GetProperty("id").GetString() });
        var variants = await CountVariantsAsync();

        await Assert.That(upload.StatusCode).IsEqualTo(HttpStatusCode.NoContent);
        await Assert.That(variants).IsEqualTo(0);
    }

    [Test]
    public async Task DeletingAnAccountRemovesItsPhotos()
    {
        using var admin = await CreateUserClientAsync("admin@example.com", UserRole.Admin);
        using var owner = await CreateUserClientAsync("owner@example.com");
        var uid = await CreateOwnerAsync(owner, ImageOwnerKind.Gadget);
        using var upload = await PutPhotoAsync(owner, ImageOwnerKind.Gadget, uid, _photos.Create());
        var ownerGlobalId = await _graphQl.GlobalIdAsync(admin, "owner@example.com");

        await _graphQl.DataAsync(admin, "mutation($id: ID!) { deleteUser(id: $id) }", new { id = ownerGlobalId });
        var variants = await CountVariantsAsync();

        await Assert.That(upload.StatusCode).IsEqualTo(HttpStatusCode.NoContent);
        await Assert.That(variants).IsEqualTo(0);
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

    private async Task<Guid> CreateOwnerAsync(HttpClient client, ImageOwnerKind kind)
    {
        var owner = kind == ImageOwnerKind.Bike
            ? await _domainGraphQl.CreateBikeAsync(client)
            : await _domainGraphQl.CreateGadgetAsync(client);
        return owner.GetProperty("uid").GetGuid();
    }

    private async Task<JsonElement> ListOwnersAsync(HttpClient client, ImageOwnerKind kind)
    {
        var field = kind == ImageOwnerKind.Bike ? "bikes" : "gadgets";
        var result = await _graphQl.DataAsync(client, $"query {{ {field}(first: 200) {{ nodes {{ id photoId }} }} }}");
        return result.GetProperty(field).GetProperty("nodes")[0];
    }

    private async Task<string?> GetPhotoIdAsync(HttpClient client, ImageOwnerKind kind)
        => (await ListOwnersAsync(client, kind)).GetProperty("photoId").GetString();

    private async Task<int> CountVariantsAsync()
    {
        await using var scope = Factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        return await db.ImageVariants.IgnoreQueryFilters().CountAsync();
    }

    private async Task<HttpResponseMessage> PutPhotoAsync(
        HttpClient client,
        ImageOwnerKind kind,
        Guid uid,
        byte[] bytes,
        string contentType = Png)
    {
        using var content = new ByteArrayContent(bytes);
        content.Headers.ContentType = new MediaTypeHeaderValue(contentType);
        return await client.PutAsync(PhotoUrl(kind, uid), content);
    }

    private string PhotoUrl(ImageOwnerKind kind, Guid uid)
        => $"/api/{(kind == ImageOwnerKind.Bike ? "bikes" : "gadgets")}/{uid:D}/photo";

    private async Task AssertPhotoErrorAsync(HttpResponseMessage response, HttpStatusCode status, string code)
    {
        await Assert.That(response.StatusCode).IsEqualTo(status);
        using var body = await JsonDocument.ParseAsync(await response.Content.ReadAsStreamAsync());
        await Assert.That(body.RootElement.GetProperty("code").GetString()).IsEqualTo(code);
    }
}
