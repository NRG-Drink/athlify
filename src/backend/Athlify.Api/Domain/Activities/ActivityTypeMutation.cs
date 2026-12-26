using Athlify.Api.Domain.Common;
using Athlify.Model.Activities;
using Athlify.Model.Database;
using Athlify.Model.Tags;
using GreenDonut.Data;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Activities;

[MutationType]
public sealed partial class ActivityTypeMutation(ActivityTypeValidation activityTypeValidation, UserLists userLists)
{
    public async Task<ActivityType> CreateActivityType(
        ActivityTypeInput activityType,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        activityTypeValidation.ThrowIfInvalid(activityType);
        await userLists.ThrowIfNameTakenAsync(db.ActivityTypes, activityType.Name, null, cancellationToken);

        var created = new ActivityType { Color = activityType.Color ?? TagColor.Gray };
        created.Rename(activityType.Name);
        db.ActivityTypes.Add(created);
        await userLists.SaveAsync(db, cancellationToken);
        return created;
    }

    public async Task<ActivityType?> UpdateActivityType(
        [ID<ActivityType>] int id,
        ActivityTypeInput activityType,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var existing = await db.ActivityTypes.FirstOrDefaultAsync(t => t.Id == id, cancellationToken);
        if (existing is null)
        {
            return null;
        }

        activityTypeValidation.ThrowIfInvalid(activityType);
        await userLists.ThrowIfNameTakenAsync(db.ActivityTypes, activityType.Name, id, cancellationToken);
        existing.Rename(activityType.Name);
        existing.Color = activityType.Color ?? existing.Color;
        await userLists.SaveAsync(db, cancellationToken);
        return existing;
    }

    [ID<ActivityType>]
    public async Task<int?> DeleteActivityType(
        [ID<ActivityType>] int id,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var existing = await db.ActivityTypes
            .IgnoreQueryFilters([AthlifyDbContext.NotDeletedFilter, AthlifyDbContext.NotMergeMemberFilter])
            .Include(t => t.Activities)
            .FirstOrDefaultAsync(t => t.Id == id, cancellationToken);
        if (existing is null)
        {
            return null;
        }

        existing.Activities.Clear();
        db.ActivityTypes.Remove(existing);
        await db.SaveChangesAsync(cancellationToken);
        return id;
    }
}
