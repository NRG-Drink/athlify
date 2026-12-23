using Athlify.Model.Activities;
using Athlify.Model.Database;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Seed.Core;

/// <summary>Database and settings a seeder works with.</summary>
public sealed record SeedContext(
    AthlifyDbContext Db,
    int UserId,
    int Seed,
    DateOnly ReferenceDate,
    SeedVolumes Volumes)
{
    public DateTime ReferenceDateTime => ReferenceDate.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);

    /// <summary>The activities of the target user including soft-deleted ones and the originals of merges.</summary>
    public IQueryable<Activity> AllActivities
        => Db.Activities.IgnoreQueryFilters([AthlifyDbContext.NotDeletedFilter, AthlifyDbContext.NotMergeMemberFilter]);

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
