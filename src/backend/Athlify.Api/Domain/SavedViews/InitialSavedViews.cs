using Athlify.Model.Database;
using Athlify.Model.SavedViews;
using Athlify.Model.Users;
using System.Text.Json;

namespace Athlify.Api.Domain.SavedViews;

/// <summary>Dashboard presets copied to every new user; the frontend owns their payload format.</summary>
public sealed class InitialSavedViews
{
    /// <summary>Version of the Dashboard payload the presets are written in.</summary>
    public const int PayloadVersion = 2;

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

    /// <summary>The Dashboard table columns in order, as the frontend shows them on a new browser.</summary>
    private readonly (string Id, int Width, bool Hidden)[] _columns =
    [
        ("period", 150, false),
        ("count", 110, false),
        ("hours", 100, false),
        ("distance", 120, false),
        ("elevationGain", 120, false),
        ("tss", 90, false),
        ("speed", 110, false),
        ("weight", 120, false),
        ("bodyFat", 120, true),
        ("muscle", 120, false),
        ("water", 120, true),
        ("bone", 120, true),
        ("ctl", 120, false),
        ("atl", 100, true),
        ("tsb", 100, true),
        ("events", 240, false),
    ];

    public string DataOf(InitialPreset preset) => JsonSerializer.Serialize(new
    {
        filters = new
        {
            period = preset.Period,
            grouping = preset.Grouping,
            typeIds = Array.Empty<string>(),
            tagIds = Array.Empty<string>(),
            layout = "columns",
        },
        sort = Array.Empty<object>(),
        columns = _columns.Select(column => new
        {
            colId = column.Id,
            width = column.Width,
            hide = column.Hidden,
            pinned = column.Id == "period" ? "left" : null,
        }),
        extra = new
        {
            charts = new[]
            {
                new
                {
                    id = "chart-1",
                    open = true,
                    metrics = new[] { "track.distance" },
                    kinds = new Dictionary<string, string>(),
                    showEvents = true,
                },
            },
            tableWidth = 40,
        },
    });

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
                Data = DataOf(preset),
            });
        }
    }
}
