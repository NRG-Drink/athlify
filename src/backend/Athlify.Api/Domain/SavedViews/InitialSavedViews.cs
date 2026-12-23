using Athlify.Model.Database;
using Athlify.Model.SavedViews;
using Athlify.Model.Users;
using System.Text.Json;

namespace Athlify.Api.Domain.SavedViews;

/// <summary>Dashboard presets copied to every new user.</summary>
public sealed class InitialSavedViews
{
    /// <summary>Version of the Dashboard payload the presets are written in.</summary>
    public const int PayloadVersion = 1;

    /// <summary>One initial preset with its period, grouping and names.</summary>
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
