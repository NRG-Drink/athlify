using Microsoft.EntityFrameworkCore;
using Athlify.Api.Domain.Common;
using Athlify.Model.Gadgets;
using Athlify.Model.Database;

namespace Athlify.Api.Domain.Gadgets;

public static class GadgetPhotoEndpoints
{
    public static IEndpointRouteBuilder MapGadgetPhotoEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/api").RequireAuthorization();
        group.MapGet("/gadgets/{uid:guid}/photo", GetAsync);
        group.MapPut("/gadgets/{uid:guid}/photo", PutAsync);
        group.MapDelete("/gadgets/{uid:guid}/photo", DeleteAsync);
        return endpoints;
    }

    private static async Task<IResult> GetAsync(
        Guid uid,
        HttpContext context,
        AthlifyDbContext db,
        PhotoUploadReader reader,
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

    private static async Task<IResult> PutAsync(
        Guid uid,
        HttpRequest request,
        AthlifyDbContext db,
        PhotoUploadReader reader,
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

    private static async Task<IResult> DeleteAsync(
        Guid uid,
        AthlifyDbContext db,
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
