using Athlify.Api.Domain.Common;
using GreenDonut.Data;
using HotChocolate.Types.Pagination;
using HotChocolate.Types.Relay;
using Microsoft.EntityFrameworkCore;
using Athlify.Model.Activities;
using Athlify.Model.Database;

namespace Athlify.Api.Domain.Activities;

[QueryType]
public sealed partial class ActivityTypeQuery
{
    private static readonly Func<SortDefinition<ActivityType>, SortDefinition<ActivityType>> DefaultOrder =
        sort => sort.AddAscending(t => t.NormalizedName).AddAscending(t => t.Id);

    [UseFiltering]
    [UseSorting]
    public async Task<PageConnection<ActivityType>> GetActivityTypes(
        PagingArguments pagingArgs,
        QueryContext<ActivityType> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var page = await db.ActivityTypes
            .With(query.Include(t => t.Id), DefaultOrder)
            .ToPageAsync(pagingArgs, cancellationToken);
        return new PageConnection<ActivityType>(page);
    }
}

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

        var created = new ActivityType();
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

public sealed class ActivityTypeNode
{
    public async Task<ActivityType?> GetAsync(
        [ID<ActivityType>] int id,
        AthlifyDbContext db,
        CancellationToken cancellationToken) =>
        await db.ActivityTypes.FirstOrDefaultAsync(t => t.Id == id, cancellationToken);
}
