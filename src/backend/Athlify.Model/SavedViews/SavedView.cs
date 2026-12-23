using Athlify.Model.Common;

namespace Athlify.Model.SavedViews;

/// <summary>A named saved view of a table or a Dashboard preset, stored per user.</summary>
public class SavedView : Entity, IOwned
{
    public const int MaxNameLength = 80;

    public int UserId { get; set; }

    /// <summary>The page the view belongs to.</summary>
    public SavedViewScope Scope { get; set; }

    public string Name { get; set; } = string.Empty;

    /// <summary>The version of the <see cref="Data"/> format; the frontend owns the format and its versions.</summary>
    public int Version { get; set; }

    /// <summary>The view as a JSON object, stored as <c>jsonb</c>; the backend does not read its fields.</summary>
    public string Data { get; set; } = "{}";

    /// <summary>The place of the view in the user's own order of its scope; equal places follow the creation date.</summary>
    public int Position { get; set; }

    public static IOrderedQueryable<SavedView> InUserOrder(IQueryable<SavedView> views)
        => views.OrderBy(v => v.Position).ThenBy(v => v.CreatedAt).ThenBy(v => v.Id);
}

/// <summary>The page a <see cref="SavedView"/> belongs to.</summary>
public enum SavedViewScope
{
    Activities,
    Events,
    BodyStats,
    Dashboard,
}
