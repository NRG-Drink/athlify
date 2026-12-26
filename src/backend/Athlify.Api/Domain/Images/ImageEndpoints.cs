using Athlify.Model.Database;
using Athlify.Model.Images;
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
        [FromServices] AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        ImageSize? requested = size switch
        {
            "thumb" => ImageSize.Thumb,
            null or "card" => ImageSize.Card,
            "full" => ImageSize.Full,
            _ => null,
        };
        if (requested is null)
        {
            return reader.Error(StatusCodes.Status400BadRequest, "PHOTO_UNKNOWN_SIZE");
        }

        var data = await db.Images
            .Where(image => image.Uid == imageId)
            .SelectMany(image => image.Variants)
            .Where(variant => variant.Size == requested)
            .Select(variant => variant.Data)
            .SingleOrDefaultAsync(cancellationToken);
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
        => PutAsync(ImageOwnerKind.Bike, uid, request, db, cancellationToken);

    public Task<IResult> PutGadgetAsync(
        [FromRoute] Guid uid,
        HttpRequest request,
        [FromServices] AthlifyDbContext db,
        CancellationToken cancellationToken)
        => PutAsync(ImageOwnerKind.Gadget, uid, request, db, cancellationToken);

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

    private async Task<IResult> PutAsync(
        ImageOwnerKind kind,
        Guid uid,
        HttpRequest request,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var (upload, error) = await reader.ReadAsync(request, cancellationToken);
        if (error is not null)
        {
            return error;
        }

        var owner = await store.FindOwnerAsync(db, kind, uid, cancellationToken);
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
