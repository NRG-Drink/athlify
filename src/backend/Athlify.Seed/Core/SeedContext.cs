using Athlify.Api.Database;
using Athlify.Api.Domain.Activities;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Seed.Core;

/// <summary>Everything a seeder needs: the database of the target user and the settings that make the data reproducible.</summary>
/// <param name="Db">A context whose current user is the target user, so the owner filter scopes every query to that user.</param>
/// <param name="UserId">The target user.</param>
/// <param name="Seed">The base of the random numbers; the same seed and reference date give the same rows.</param>
/// <param name="ReferenceDate">The day that all date-relative data counts back from instead of the clock.</param>
/// <param name="Volumes">The number of rows per area.</param>
public sealed record SeedContext(
    AthlifyDbContext Db,
    int UserId,
    int Seed,
    DateOnly ReferenceDate,
    SeedVolumes Volumes)
{
    public DateTime ReferenceDateTime => ReferenceDate.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);

    /// <summary>The activities of the target user including soft-deleted ones and the originals of merges.</summary>
    public IQueryable<Activity> AllActivities =>
        Db.Activities.IgnoreQueryFilters([AthlifyDbContext.NotDeletedFilter, AthlifyDbContext.NotMergeMemberFilter]);

    /// <summary>A seed per area, so adding or removing an area does not change the rows of the others.</summary>
    public int SubSeed(string name)
    {
        var hash = 2166136261u;
        foreach (var character in name)
        {
            hash = (hash ^ character) * 16777619u;
        }

        return unchecked(Seed + (int)hash);
    }
}
