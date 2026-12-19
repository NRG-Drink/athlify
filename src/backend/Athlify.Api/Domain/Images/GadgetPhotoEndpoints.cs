using Athlify.Model.Database;
using Athlify.Model.Gadgets;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Images;

public sealed class GadgetPhotoEndpoints
{
    public async Task<IResult> GetAsync(
        [FromRoute] Guid uid,
        HttpContext context,
        [FromServices] AthlifyDbContext db,
        [FromServices] ImageUploadReader reader,
        CancellationToken cancellationToken)
    {
        var photo = await db.GadgetPhotos
            .Join(db.Gadgets.Where(gadget => gadget.Uid == uid),
                photo => photo.GadgetId,
                gadget => gadget.Id,
                (photo, _) => new { photo.ContentType, photo.Data })
            .AsNoTracking()
            .SingleOrDefaultAsync(cancellationToken);
        return photo is null ? Results.NotFound() : reader.Image(photo.ContentType, photo.Data, context);
    }

    public async Task<IResult> PutAsync(
        [FromRoute] Guid uid,
        HttpRequest request,
        [FromServices] AthlifyDbContext db,
        [FromServices] ImageUploadReader reader,
        CancellationToken cancellationToken)
    {
        var (upload, error) = await reader.ReadAsync(request, cancellationToken);
        if (error is not null)
        {
            return error;
        }

        var gadgetId = await db.Gadgets
            .Where(gadget => gadget.Uid == uid)
            .Select(gadget => (int?)gadget.Id)
            .SingleOrDefaultAsync(cancellationToken);
        if (gadgetId is null)
        {
            return Results.NotFound();
        }

        var photo = await db.GadgetPhotos
            .SingleOrDefaultAsync(existing => existing.GadgetId == gadgetId.Value, cancellationToken);
        if (photo is null)
        {
            db.GadgetPhotos.Add(new GadgetPhoto
            {
                GadgetId = gadgetId.Value,
                ContentType = upload!.ContentType,
                Data = upload.Data,
            });
        }
        else
        {
            photo.ContentType = upload!.ContentType;
            photo.Data = upload.Data;
        }

        await db.SaveChangesAsync(cancellationToken);
        return Results.NoContent();
    }

    public async Task<IResult> DeleteAsync(
        [FromRoute] Guid uid,
        [FromServices] AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var gadgetId = await db.Gadgets
            .Where(gadget => gadget.Uid == uid)
            .Select(gadget => (int?)gadget.Id)
            .SingleOrDefaultAsync(cancellationToken);
        if (gadgetId is null)
        {
            return Results.NotFound();
        }

        var photo = await db.GadgetPhotos
            .SingleOrDefaultAsync(existing => existing.GadgetId == gadgetId.Value, cancellationToken);
        if (photo is not null)
        {
            db.GadgetPhotos.Remove(photo);
            await db.SaveChangesAsync(cancellationToken);
        }

        return Results.NoContent();
    }
}
