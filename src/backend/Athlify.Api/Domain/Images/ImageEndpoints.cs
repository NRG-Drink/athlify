using Athlify.Model.Database;
using Athlify.Model.Images;
using Athlify.Model.Users;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Images;

public sealed class ImageEndpoints(ImageStore store, ImageUploadReader reader, ImageProcessor processor)
{
    private const string CacheForever = "private, max-age=31536000, immutable";

    public async Task<IResult> GetAsync(
        [FromRoute] Guid imageId,
        [FromQuery] string? size,
        HttpContext context,
        [FromServices] ICurrentUser currentUser,
        [FromServices] AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        ImageSize? requested = size switch
        {
            "200" => ImageSize.Px200,
            null or "600" => ImageSize.Px600,
            "1200" => ImageSize.Px1200,
            "2560" => ImageSize.Px2560,
            _ => null,
        };
        if (requested is null)
        {
            return reader.Error(StatusCodes.Status400BadRequest, "PHOTO_UNKNOWN_SIZE");
        }

        var data = await ReadDataAsync(db.Images.Where(image => image.Uid == imageId), requested.Value, cancellationToken);
        if (data is null && await IsAdminAsync(currentUser, db, cancellationToken))
        {
            var avatars = db.Images
                .IgnoreQueryFilters([AthlifyDbContext.OwnerFilter])
                .Where(image => image.Uid == imageId && image.AvatarUserId != null);
            data = await ReadDataAsync(avatars, requested.Value, cancellationToken);
        }

        if (data is null)
        {
            return Results.NotFound();
        }

        context.Response.Headers.CacheControl = CacheForever;
        context.Response.Headers.XContentTypeOptions = "nosniff";
        return Results.Bytes(data, "image/webp");
    }

    public Task<IResult> PutBikeAsync(
        [FromRoute] Guid uid,
        HttpRequest request,
        [FromServices] AthlifyDbContext db,
        CancellationToken cancellationToken)
        => PutAsync(request, token => store.FindOwnerAsync(db, ImageOwnerKind.Bike, uid, token), db, cancellationToken);

    public Task<IResult> PutGadgetAsync(
        [FromRoute] Guid uid,
        HttpRequest request,
        [FromServices] AthlifyDbContext db,
        CancellationToken cancellationToken)
        => PutAsync(request, token => store.FindOwnerAsync(db, ImageOwnerKind.Gadget, uid, token), db, cancellationToken);

    public Task<IResult> DeleteBikeAsync(
        [FromRoute] Guid uid,
        [FromServices] AthlifyDbContext db,
        CancellationToken cancellationToken)
        => DeleteAsync(ImageOwnerKind.Bike, uid, db, cancellationToken);

    public Task<IResult> DeleteGadgetAsync(
        [FromRoute] Guid uid,
        [FromServices] AthlifyDbContext db,
        CancellationToken cancellationToken)
        => DeleteAsync(ImageOwnerKind.Gadget, uid, db, cancellationToken);

    public Task<IResult> PutAvatarAsync(
        HttpRequest request,
        [FromServices] ICurrentUser currentUser,
        [FromServices] AthlifyDbContext db,
        CancellationToken cancellationToken)
        => PutAsync(
            request,
            _ => Task.FromResult<ImageOwner?>(OwnAvatar(currentUser)),
            db,
            cancellationToken);

    public async Task<IResult> DeleteAvatarAsync(
        [FromServices] ICurrentUser currentUser,
        [FromServices] AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        await store.RemoveAsync(db, OwnAvatar(currentUser), cancellationToken);
        return Results.NoContent();
    }

    private static ImageOwner OwnAvatar(ICurrentUser currentUser)
        => new(ImageOwnerKind.User, currentUser.UserId!.Value);

    private static Task<byte[]?> ReadDataAsync(
        IQueryable<Image> images,
        ImageSize size,
        CancellationToken cancellationToken)
        => images
            .SelectMany(image => image.Variants)
            .Where(variant => variant.Size == size)
            .Select(variant => (byte[]?)variant.Data)
            .SingleOrDefaultAsync(cancellationToken);

    private static Task<bool> IsAdminAsync(
        ICurrentUser currentUser,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
        => db.Users.AnyAsync(user => user.Id == currentUser.UserId && user.Role == UserRole.Admin, cancellationToken);

    private async Task<IResult> PutAsync(
        HttpRequest request,
        Func<CancellationToken, Task<ImageOwner?>> findOwnerAsync,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var (upload, error) = await reader.ReadAsync(request, cancellationToken);
        if (error is not null)
        {
            return error;
        }

        var owner = await findOwnerAsync(cancellationToken);
        if (owner is null)
        {
            return Results.NotFound();
        }

        var variants = await processor.ProcessAsync(upload!, cancellationToken);
        if (variants is null)
        {
            return reader.Error(StatusCodes.Status400BadRequest, "PHOTO_INVALID_IMAGE");
        }

        await store.ReplaceAsync(db, owner, variants, cancellationToken);
        return Results.NoContent();
    }

    private async Task<IResult> DeleteAsync(
        ImageOwnerKind kind,
        Guid uid,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var owner = await store.FindOwnerAsync(db, kind, uid, cancellationToken);
        if (owner is null)
        {
            return Results.NotFound();
        }

        await store.RemoveAsync(db, owner, cancellationToken);
        return Results.NoContent();
    }
}
