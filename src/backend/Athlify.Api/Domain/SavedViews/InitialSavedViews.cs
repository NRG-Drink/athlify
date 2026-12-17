using System.Text.Json;
using Athlify.Api.Domain.Users;
using Athlify.Model.Database;
using Athlify.Model.SavedViews;
using Athlify.Model.Users;

namespace Athlify.Api.Domain.SavedViews;

/// <summary>
/// The Dashboard presets every new user starts with. They are copied into the user's own Saved views once, so the
/// user can delete or overwrite them without affecting anybody else. The payload is the Dashboard's
/// <c>search</c> format (version <see cref="PayloadVersion"/>), which the frontend owns.
/// </summary>
public sealed class InitialSavedViews
{
    /// <summary>Version of the Dashboard payload the presets are written in.</summary>
    public const int PayloadVersion = 1;

    /// <summary>A preset of the initial set: the period it selects, the grouping that suits it and its name per language.</summary>
    public sealed record InitialPreset(string Period, string Grouping, string GermanName, string EnglishName);

    public IReadOnlyList<InitialPreset> Presets { get; } =
    [
        new("42d", "day", "42 Tage", "42 days"),
        new("ytd", "week", "YTD", "YTD"),
        new("firstHalf", "week", "1. Halbjahr", "First half"),
        new("secondHalf", "week", "2. Halbjahr", "Second half"),
        new("fullYear", "month", "Ganzes Jahr", "Full year"),
        new("all", "year", "Alle Daten", "All data"),
    ];

    /// <summary>Adds the presets of a saved user to the context; the caller saves.</summary>
    public void Add(AthlifyDbContext db, User user)
    {
        foreach (var preset in Presets)
        {
            db.SavedViews.Add(new SavedView
            {
                UserId = user.Id,
                Scope = SavedViewScope.Dashboard,
                Name = user.Language == Language.En ? preset.EnglishName : preset.GermanName,
                Version = PayloadVersion,
                Data = JsonSerializer.Serialize(new { search = $"period={preset.Period}&group={preset.Grouping}" }),
            });
        }
    }
}
