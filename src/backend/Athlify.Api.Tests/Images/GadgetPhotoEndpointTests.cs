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
public class GadgetPhotoEndpointTests : WebApiTestBase
{
    private readonly GraphQl _graphQl = new();
    private readonly DomainGraphQl _domainGraphQl = new();

    private const int MaxFileSizeBytes = 5 * 1024 * 1024;
    private const string ValidPhotoContentType = "image/png";

    [Test]
    public async Task PhotoCanBeStoredReadReplacedAndRemoved()
    {
        using var client = await CreateUserClientAsync();
        var gadget = await _domainGraphQl.CreateGadgetAsync(client);
        var uid = gadget.GetProperty("uid").GetGuid();
        var firstPhoto = CreatePng();
        var replacement = CreatePng(SKColors.Coral);

        using var firstResponse = await PutPhotoAsync(client, uid, firstPhoto, ValidPhotoContentType);
        using var firstRead = await client.GetAsync(PhotoUrl(uid));
        var hasPhotoAfterUpload = await GetHasPhotoAsync(client);
        using var replacementResponse = await PutPhotoAsync(client, uid, replacement, ValidPhotoContentType);
        using var secondRead = await client.GetAsync(PhotoUrl(uid));
        using var deleteResponse = await client.DeleteAsync(PhotoUrl(uid));
        using var repeatDeleteResponse = await client.DeleteAsync(PhotoUrl(uid));
        using var readAfterDelete = await client.GetAsync(PhotoUrl(uid));
        var hasPhotoAfterDelete = await GetHasPhotoAsync(client);

        await Assert.That(firstResponse.StatusCode).IsEqualTo(HttpStatusCode.NoContent);
        await Assert.That(firstRead.StatusCode).IsEqualTo(HttpStatusCode.OK);
        await Assert.That((await firstRead.Content.ReadAsByteArrayAsync()).SequenceEqual(firstPhoto)).IsTrue();
        await Assert.That(firstRead.Content.Headers.ContentType?.MediaType).IsEqualTo(ValidPhotoContentType);
        await Assert.That(firstRead.Headers.CacheControl?.Private).IsTrue();
        await Assert.That(firstRead.Headers.CacheControl?.NoStore).IsTrue();
        await Assert.That(firstRead.Headers.GetValues("X-Content-Type-Options").Single()).IsEqualTo("nosniff");
        await Assert.That(replacementResponse.StatusCode).IsEqualTo(HttpStatusCode.NoContent);
        await Assert.That((await secondRead.Content.ReadAsByteArrayAsync()).SequenceEqual(replacement)).IsTrue();
        await Assert.That(deleteResponse.StatusCode).IsEqualTo(HttpStatusCode.NoContent);
        await Assert.That(repeatDeleteResponse.StatusCode).IsEqualTo(HttpStatusCode.NoContent);
        await Assert.That(readAfterDelete.StatusCode).IsEqualTo(HttpStatusCode.NotFound);
        await Assert.That(hasPhotoAfterUpload).IsTrue();
        await Assert.That(hasPhotoAfterDelete).IsFalse();
    }

    [Test]
    public async Task PhotoRouteRequiresAuthentication()
    {
        using var client = Factory.CreateClient();

        using var response = await client.GetAsync(PhotoUrl(Guid.NewGuid()));

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.Unauthorized);
    }

    [Test]
    public async Task ForeignAndUnknownGadgetIdsReturnTheSameNotFoundResponse()
    {
        using var owner = await CreateUserClientAsync("owner@example.com");
        using var otherUser = await CreateUserClientAsync("other@example.com");
        var gadget = await _domainGraphQl.CreateGadgetAsync(owner);
        var uid = gadget.GetProperty("uid").GetGuid();

        using var foreignResponse = await otherUser.GetAsync(PhotoUrl(uid));
        using var unknownResponse = await otherUser.GetAsync(PhotoUrl(Guid.NewGuid()));

        await Assert.That(foreignResponse.StatusCode).IsEqualTo(HttpStatusCode.NotFound);
        await Assert.That(unknownResponse.StatusCode).IsEqualTo(HttpStatusCode.NotFound);
    }

    [Test]
    public async Task UnsupportedMismatchedAndInvalidImagesAreRejected()
    {
        using var client = await CreateUserClientAsync();
        var gadget = await _domainGraphQl.CreateGadgetAsync(client);
        var uid = gadget.GetProperty("uid").GetGuid();

        using var unsupported = await PutPhotoAsync(client, uid, "<svg/>"u8.ToArray(), "image/svg+xml");
        using var mismatch = await PutPhotoAsync(client, uid, CreatePng(), "image/jpeg");
        using var invalid = await PutPhotoAsync(client, uid, "not an image"u8.ToArray(), ValidPhotoContentType);

        await AssertPhotoErrorAsync(unsupported, HttpStatusCode.UnsupportedMediaType, "PHOTO_UNSUPPORTED_TYPE");
        await AssertPhotoErrorAsync(mismatch, HttpStatusCode.BadRequest, "PHOTO_CONTENT_TYPE_MISMATCH");
        await AssertPhotoErrorAsync(invalid, HttpStatusCode.BadRequest, "PHOTO_INVALID_IMAGE");
    }

    [Test]
    public async Task BodySizeLimitIsEnforcedBeforeImageDecoding()
    {
        using var client = await CreateUserClientAsync();
        var gadget = await _domainGraphQl.CreateGadgetAsync(client);
        var uid = gadget.GetProperty("uid").GetGuid();
        var payload = new byte[MaxFileSizeBytes + 1];

        using var response = await PutPhotoAsync(client, uid, payload, ValidPhotoContentType);

        await AssertPhotoErrorAsync(response, HttpStatusCode.RequestEntityTooLarge, "PHOTO_TOO_LARGE");
    }

    [Test]
    public async Task MaximumFileSizeIsAccepted()
    {
        using var client = await CreateUserClientAsync();
        var gadget = await _domainGraphQl.CreateGadgetAsync(client);
        var payload = new byte[MaxFileSizeBytes];
        var png = CreatePng();
        Buffer.BlockCopy(png, 0, payload, 0, png.Length);

        using var response = await PutPhotoAsync(
            client,
            gadget.GetProperty("uid").GetGuid(),
            payload,
            ValidPhotoContentType);

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.NoContent);
    }

    [Test]
    public async Task ExcessiveImageDimensionsAreRejected()
    {
        using var client = await CreateUserClientAsync();
        var gadget = await _domainGraphQl.CreateGadgetAsync(client);

        using var response = await PutPhotoAsync(
            client,
            gadget.GetProperty("uid").GetGuid(),
            CreatePng(width: 10_001),
            ValidPhotoContentType);

        await AssertPhotoErrorAsync(response, HttpStatusCode.RequestEntityTooLarge, "PHOTO_TOO_LARGE_DIMENSIONS");
    }

    [Test]
    public async Task ExcessiveDecodedPixelCountIsRejected()
    {
        using var client = await CreateUserClientAsync();
        var gadget = await _domainGraphQl.CreateGadgetAsync(client);

        using var response = await PutPhotoAsync(
            client,
            gadget.GetProperty("uid").GetGuid(),
            CreatePng(width: 4_001, height: 4_000),
            ValidPhotoContentType);

        await AssertPhotoErrorAsync(response, HttpStatusCode.RequestEntityTooLarge, "PHOTO_TOO_LARGE_DIMENSIONS");
    }

    [Test]
    public async Task DeletingGadgetRemovesItsPhotoFromInMemoryPersistence()
    {
        using var client = await CreateUserClientAsync();
        var gadget = await _domainGraphQl.CreateGadgetAsync(client);
        var uid = gadget.GetProperty("uid").GetGuid();
        using var upload = await PutPhotoAsync(client, uid, CreatePng(), ValidPhotoContentType);
        var gadgetId = await FindGadgetIdAsync(uid);

        var delete = await _graphQl.DataAsync(
            client,
            DeleteGadgetMutation,
            new { id = gadget.GetProperty("id").GetString() });
        bool photoExists;
        await using (var scope = Factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
            photoExists = await db.GadgetPhotos
                .IgnoreQueryFilters()
                .AnyAsync(photo => photo.GadgetId == gadgetId);
        }

        await Assert.That(upload.StatusCode).IsEqualTo(HttpStatusCode.NoContent);
        await Assert.That(delete.GetProperty("deleteGadget").GetString())
            .IsEqualTo(gadget.GetProperty("id").GetString());
        await Assert.That(photoExists).IsFalse();
    }

    [Test]
    public async Task DeletingAccountRemovesItsPhotoFromInMemoryPersistence()
    {
        using var admin = await CreateUserClientAsync("admin@example.com", UserRole.Admin);
        using var owner = await CreateUserClientAsync("owner@example.com");
        var gadget = await _domainGraphQl.CreateGadgetAsync(owner);
        var uid = gadget.GetProperty("uid").GetGuid();
        using var upload = await PutPhotoAsync(owner, uid, CreatePng(), ValidPhotoContentType);
        var ownerId = (await GetUserAsync("owner@example.com")).Id;
        var gadgetId = await FindGadgetIdAsync(uid);
        var ownerGlobalId = await _graphQl.GlobalIdAsync(admin, "owner@example.com");

        var deletion = await _graphQl.DataAsync(
            admin,
            "mutation($id: ID!) { deleteUser(id: $id) }",
            new { id = ownerGlobalId });
        bool photoExists;
        await using (var scope = Factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
            photoExists = await db.GadgetPhotos
                .IgnoreQueryFilters()
                .AnyAsync(photo => photo.GadgetId == gadgetId && photo.UserId == ownerId);
        }

        await Assert.That(upload.StatusCode).IsEqualTo(HttpStatusCode.NoContent);
        await Assert.That(deletion.GetProperty("deleteUser").GetString()).IsEqualTo(ownerGlobalId);
        await Assert.That(photoExists).IsFalse();
    }

    private async Task<int> FindGadgetIdAsync(Guid uid)
    {
        await using var scope = Factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        return await db.Gadgets
            .IgnoreQueryFilters()
            .Where(gadget => gadget.Uid == uid)
            .Select(gadget => gadget.Id)
            .SingleAsync();
    }

    private async Task<bool> GetHasPhotoAsync(HttpClient client)
    {
        var result = await _graphQl.DataAsync(
            client,
            "query { gadgets(first: 200) { nodes { hasPhoto } } }");
        return result.GetProperty("gadgets").GetProperty("nodes")[0].GetProperty("hasPhoto").GetBoolean();
    }

    private static async Task<HttpResponseMessage> PutPhotoAsync(
        HttpClient client,
        Guid uid,
        byte[] bytes,
        string contentType)
    {
        using var content = new ByteArrayContent(bytes);
        content.Headers.ContentType = new MediaTypeHeaderValue(contentType);
        return await client.PutAsync(PhotoUrl(uid), content);
    }

    private static string PhotoUrl(Guid uid) => $"/api/gadgets/{uid:D}/photo";

    private static byte[] CreatePng(SKColor color = default, int width = 1, int height = 1)
    {
        using var bitmap = new SKBitmap(width, height);
        bitmap.Erase(color == default ? SKColors.Cyan : color);
        using var image = SKImage.FromBitmap(bitmap);
        using var data = image.Encode(SKEncodedImageFormat.Png, 100);
        return data.ToArray();
    }

    private static async Task AssertPhotoErrorAsync(
        HttpResponseMessage response,
        HttpStatusCode status,
        string code)
    {
        await Assert.That(response.StatusCode).IsEqualTo(status);
        using var body = await JsonDocument.ParseAsync(await response.Content.ReadAsStreamAsync());
        await Assert.That(body.RootElement.GetProperty("code").GetString()).IsEqualTo(code);
    }
}
