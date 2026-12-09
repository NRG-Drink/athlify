using Athlify.Api.Database;
using Athlify.Api.Domain.Common;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Activities;

/// <summary>
/// The merge rules. A merged activity is an ordinary <see cref="Activity"/> with <see cref="Source.Merged"/> that
/// starts with the first original's type, description, bicycle, gadgets and tags and with the originals' summed values.
/// The originals stay in the table, point to it through <see cref="Activity.MergedIntoId"/> and are hidden by the
/// named query filter. The sums are calculated when originals are merged, added or removed and are editable
/// afterwards; nothing recalculates them silently.
/// </summary>
public sealed class ActivityMerging
{
    public const int MinimumMembers = 2;

    /// <summary>Loads the originals of a merge, whatever the user's query filters hide.</summary>
    public Task<Activity?> LoadMergedAsync(AthlifyDbContext db, int mergedId, CancellationToken cancellationToken) =>
        WithoutMemberFilter(db)
            .Include(a => a.MergedActivities)
            .Include(a => a.Tags)
            .Include(a => a.Gadgets)
            .FirstOrDefaultAsync(a => a.Id == mergedId && a.Source == Source.Merged, cancellationToken);

    /// <summary>
    /// Loads the activities to merge. A merged activity among them is merged flat: it is removed and its originals
    /// take its place. An original that already belongs to a merge cannot be picked directly.
    /// </summary>
    public async Task<List<Activity>> LoadCandidatesAsync(
        AthlifyDbContext db,
        IEnumerable<int> activityIds,
        CancellationToken cancellationToken)
    {
        var activities = await Links.LoadAllAsync(
            WithoutMemberFilter(db).Include(a => a.Tags).Include(a => a.Gadgets),
            activityIds,
            "Activity",
            cancellationToken);
        if (activities.Any(a => a.MergedIntoId is not null))
        {
            throw DomainErrors.Validation("An activity is already part of a merge. Remove it there first.");
        }

        var mergedRows = activities.Where(a => a.Source == Source.Merged).ToList();
        if (mergedRows.Count == 0)
        {
            return activities;
        }

        var mergedIds = mergedRows.Select(a => a.Id).ToList();
        var flattened = await WithoutMemberFilter(db)
            .Include(a => a.Tags)
            .Include(a => a.Gadgets)
            .Where(a => a.MergedIntoId != null && mergedIds.Contains(a.MergedIntoId.Value))
            .ToListAsync(cancellationToken);
        foreach (var row in mergedRows)
        {
            Split(db, row);
        }

        return [.. activities.Where(a => a.Source != Source.Merged), .. flattened];
    }

    public Activity Create(IReadOnlyCollection<Activity> originals)
    {
        var first = Ordered(originals).First();
        var merged = new Activity
        {
            Date = first.Date,
            TypeId = first.TypeId,
            Name = first.Name,
            Description = first.Description,
            Mood = first.Mood,
            Effort = first.Effort,
            Wind = first.Wind,
            BikeId = first.BikeId,
            Source = Source.Merged,
            Tags = [.. first.Tags],
            Gadgets = [.. first.Gadgets],
        };
        Add(merged, originals);
        return merged;
    }

    public void Add(Activity merged, IReadOnlyCollection<Activity> originals)
    {
        foreach (var original in originals)
        {
            merged.MergedActivities.Add(original);
        }

        Recalculate(merged);
    }

    /// <summary>Takes the original out; the merge dissolves when fewer than two remain, which the result tells.</summary>
    public bool Remove(AthlifyDbContext db, Activity merged, Activity original)
    {
        merged.MergedActivities.Remove(original);
        if (merged.MergedActivities.Count >= MinimumMembers)
        {
            Recalculate(merged);
            return true;
        }

        Split(db, merged);
        return false;
    }

    public void Split(AthlifyDbContext db, Activity merged)
    {
        merged.MergedActivities.Clear();
        db.Activities.Remove(merged);
    }

    /// <summary>Calculates the values again from the originals, discarding manual edits of the merged activity.</summary>
    public void Reset(Activity merged) => Recalculate(merged);

    public static IQueryable<Activity> WithoutMemberFilter(AthlifyDbContext db) =>
        db.Activities.IgnoreQueryFilters([AthlifyDbContext.NotMergeMemberFilter]);

    private static void Recalculate(Activity merged)
    {
        var originals = merged.MergedActivities.ToList();
        merged.Time = originals.Sum(a => a.Time);
        merged.Distance = originals.Sum(a => a.Distance);
        merged.ElevationGain = SumOrNull(originals.Select(a => a.ElevationGain));
        merged.Tss = SumOrNull(originals.Select(a => a.Tss));
        merged.HeartRateMin = originals.Min(a => a.HeartRateMin);
        merged.HeartRateMax = originals.Max(a => a.HeartRateMax);
        merged.HeartRateAverage = WeightedHeartRate(originals);
        merged.Date = Ordered(originals).First().Date;
        merged.ElapsedTime = SpanOrSummedTime(originals, merged.Date, merged.Time);
        merged.Recalculate();
    }

    private static IEnumerable<Activity> Ordered(IEnumerable<Activity> originals) =>
        originals.OrderBy(a => a.Date).ThenBy(a => a.Id);

    private static int SpanOrSummedTime(IEnumerable<Activity> originals, DateTime start, int summedTime)
    {
        var end = originals.Max(a => a.Date.AddSeconds(a.ElapsedTime ?? a.Time));
        var span = (int)Math.Min(Math.Round((end - start).TotalSeconds), int.MaxValue);
        return Math.Max(span, summedTime);
    }

    private static int? WeightedHeartRate(IReadOnlyCollection<Activity> originals)
    {
        var measured = originals.Where(a => a.HeartRateAverage is not null && a.Time > 0).ToList();
        var seconds = measured.Sum(a => (long)a.Time);
        return seconds == 0
            ? null
            : (int)Math.Round(measured.Sum(a => (double)a.HeartRateAverage!.Value * a.Time) / seconds);
    }

    private static double? SumOrNull(IEnumerable<double?> values)
    {
        var present = values.Where(v => v is not null).ToList();
        return present.Count == 0 ? null : present.Sum();
    }
}
