using Athlify.Model.Activities;
using Athlify.Seed.Core;

namespace Athlify.Seed.Seeders;

/// <summary>Activities of the TSS profile.</summary>
public sealed class TssActivities
{
    public Activity Create(SeedContext context, ActivityType type, DateTime date, double? tss, string description)
    {
        var activity = new Activity
        {
            UserId = context.UserId,
            Date = DateTime.SpecifyKind(date, DateTimeKind.Utc),
            Type = type,
            TypeId = type.Id,
            Time = 3600,
            Distance = 30,
            Tss = tss,
            Description = description,
        };
        activity.Recalculate();
        return activity;
    }

    public IQueryable<Activity> WithDescription(SeedContext context, string description)
        => context.AllActivities
            .Where(activity => activity.Description == description);
}
