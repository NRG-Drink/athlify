using Athlify.Api.Domain.Common;
using GreenDonut.Data;
using HotChocolate.Types.Relay;
using Microsoft.EntityFrameworkCore;
using Athlify.Model.Activities;
using Athlify.Model.Bikes;
using Athlify.Model.Common;
using Athlify.Model.Database;

namespace Athlify.Api.Domain.Activities;

[MutationType]
public sealed partial class ActivityMutation(ActivityValidation activityValidation, ActivityNode activityNode)
{
    public async Task<Activity> CreateActivity(
        ActivityInput activity,
        QueryContext<Activity> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        activityValidation.ThrowIfInvalid(activity, DateTime.UtcNow);
        var created = new Activity();
        await ApplyAsync(created, activity, db, cancellationToken);
        db.Activities.Add(created);
        await db.SaveChangesAsync(cancellationToken);
        return (await activityNode.GetAsync(created.Id, query, db, cancellationToken))!;
    }

    public async Task<Activity?> UpdateActivity(
        [ID<Activity>] int id,
        ActivityInput activity,
        QueryContext<Activity> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        activityValidation.ThrowIfInvalid(activity, DateTime.UtcNow);
        var existing = await LoadAsync(db, id, includeOriginals: true, cancellationToken);
        if (existing is null)
        {
            return null;
        }

        await ApplyAsync(existing, activity, db, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
        return await Projection.FirstOrDefaultAsync(
            ActivityMerging.WithoutMemberFilter(db), id, query, cancellationToken);
    }

    [ID<Activity>]
    public async Task<int?> DeleteActivity(
        [ID<Activity>] int id,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var existing = await LoadAsync(db, id, includeOriginals: false, cancellationToken);
        if (existing is null)
        {
            return null;
        }

        var now = DateTime.UtcNow;
        existing.DeletedAt = now;
        if (existing.Source == Source.Merged)
        {
            await foreach (var original in ActivityMerging.WithoutMemberFilter(db)
                               .Where(a => a.MergedIntoId == id)
                               .AsAsyncEnumerable()
                               .WithCancellation(cancellationToken))
            {
                original.DeletedAt = now;
            }
        }

        await db.SaveChangesAsync(cancellationToken);
        return id;
    }

    private static Task<Activity?> LoadAsync(
        AthlifyDbContext db,
        int id,
        bool includeOriginals,
        CancellationToken cancellationToken) =>
        db.Activities
            .IgnoreQueryFilters(includeOriginals
                ? [AthlifyDbContext.NotDeletedFilter, AthlifyDbContext.NotMergeMemberFilter]
                : [AthlifyDbContext.NotDeletedFilter])
            .Where(a => a.DeletedAt == null)
            .Include(a => a.Tags)
            .Include(a => a.Gadgets)
            .FirstOrDefaultAsync(a => a.Id == id, cancellationToken);

    private static async Task ApplyAsync(Activity target, ActivityInput input, AthlifyDbContext db, CancellationToken cancellationToken)
    {
        var type = await Links.LoadOptionalAsync(db.ActivityTypes, input.TypeId, "Activity type", cancellationToken);
        var bike = await Links.LoadOptionalAsync(db.Bikes, input.BikeId, "Bicycle", cancellationToken);
        var gadgets = await Links.LoadAllAsync(db.Gadgets, input.GadgetIds, "Gadget", cancellationToken);
        var tags = await Links.LoadAllAsync(db.Tags, input.TagIds, "Tag", cancellationToken);

        target.Date = UtcDateTime.Normalize(input.Date);
        target.Type = type;
        target.TypeId = type?.Id;
        target.Time = input.Time;
        target.ElapsedTime = input.ElapsedTime;
        target.Distance = input.Distance;
        target.ElevationGain = input.ElevationGain;
        target.Tss = input.Tss;
        target.Name = Text.OrNull(input.Name);
        target.Description = Text.OrNull(input.Description);
        target.HeartRateMin = input.HeartRateMin;
        target.HeartRateMax = input.HeartRateMax;
        target.HeartRateAverage = input.HeartRateAverage;
        target.Mood = input.Mood;
        target.Effort = input.Effort;
        target.Wind = input.Wind;
        target.Bike = bike;
        target.BikeId = bike?.Id;
        Links.ReplaceWith(target.Gadgets, gadgets);
        Links.ReplaceWith(target.Tags, tags);
        target.Recalculate();
    }
}
