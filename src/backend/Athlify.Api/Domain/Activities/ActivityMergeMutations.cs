using Athlify.Api.Domain.Common;
using Athlify.Model.Activities;
using Athlify.Model.Database;
using GreenDonut.Data;
using HotChocolate.Types.Relay;

namespace Athlify.Api.Domain.Activities;

[MutationType]
public sealed partial class ActivityMergeMutation(ActivityMerging merging, ActivityNode activityNode)
{
    public async Task<Activity> MergeActivities(
        [ID<Activity>] IReadOnlyList<int> activityIds,
        QueryContext<Activity> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        ThrowIfTooFew(activityIds);
        var originals = await merging.LoadCandidatesAsync(db, activityIds, cancellationToken);
        var merged = merging.Create(originals);
        db.Activities.Add(merged);
        await db.SaveChangesAsync(cancellationToken);
        return (await activityNode.GetAsync(merged.Id, query, db, cancellationToken))!;
    }

    public async Task<Activity?> AddActivitiesToMerge(
        [ID<Activity>] int mergeId,
        [ID<Activity>] IReadOnlyList<int> activityIds,
        QueryContext<Activity> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var merged = await merging.LoadMergedAsync(db, mergeId, cancellationToken);
        if (merged is null)
        {
            return null;
        }

        var errors = new ValidationErrors();
        errors.AddIf(activityIds.Contains(mergeId), "A merge cannot be added to itself.");
        errors.ThrowIfAny();
        var originals = await merging.LoadCandidatesAsync(db, activityIds, cancellationToken);
        merging.Add(merged, originals);
        await db.SaveChangesAsync(cancellationToken);
        return await activityNode.GetAsync(mergeId, query, db, cancellationToken);
    }

    /// <summary>Returns null when fewer than two originals remain and the merge dissolved.</summary>
    public async Task<Activity?> RemoveActivityFromMerge(
        [ID<Activity>] int mergeId,
        [ID<Activity>] int activityId,
        QueryContext<Activity> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var merged = await merging.LoadMergedAsync(db, mergeId, cancellationToken);
        if (merged is null)
        {
            return null;
        }

        var original = merged.MergedActivities.FirstOrDefault(a => a.Id == activityId)
            ?? throw DomainErrors.Validation("The activity is not part of this merge.");
        var kept = merging.Remove(db, merged, original);
        await db.SaveChangesAsync(cancellationToken);
        return kept ? await activityNode.GetAsync(mergeId, query, db, cancellationToken) : null;
    }

    /// <summary>Calculates the merged activity's values from its originals again.</summary>
    public async Task<Activity?> ResetMergedActivity(
        [ID<Activity>] int id,
        QueryContext<Activity> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var merged = await merging.LoadMergedAsync(db, id, cancellationToken);
        if (merged is null)
        {
            return null;
        }

        merging.Reset(merged);
        await db.SaveChangesAsync(cancellationToken);
        return await activityNode.GetAsync(id, query, db, cancellationToken);
    }

    /// <summary>Removes the merged activity and shows its originals again.</summary>
    [ID<Activity>]
    public async Task<int?> SplitActivity(
        [ID<Activity>] int id,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var merged = await merging.LoadMergedAsync(db, id, cancellationToken);
        if (merged is null)
        {
            return null;
        }

        merging.Split(db, merged);
        await db.SaveChangesAsync(cancellationToken);
        return id;
    }

    private static void ThrowIfTooFew(IReadOnlyList<int> activityIds)
    {
        var errors = new ValidationErrors();
        errors.AddIf(activityIds.Distinct().Count() < ActivityMerging.MinimumMembers,
            $"A merge needs at least {ActivityMerging.MinimumMembers} activities.");
        errors.ThrowIfAny();
    }
}
