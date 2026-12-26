using Athlify.Model.Common;
using Athlify.Model.Tags;

namespace Athlify.Model.SavedViews;

/// <summary>A named saved view of a table or a Dashboard preset, stored per user.</summary>
public sealed class SavedView : Entity, IOwned
{
    public const int MaxNameLength = 80;

    public int UserId { get; set; }

    /// <summary>The page the view belongs to.</summary>
    public SavedViewScope Scope { get; set; }

    public string Name { get; set; } = string.Empty;

    /// <summary>The colour the user chose; empty for an automatic one.</summary>
    public TagColor? Color { get; set; }

    /// <summary>Version of the <see cref="Data"/> format.</summary>
    public int Version { get; set; }

    /// <summary>The view as a JSON object, stored as <c>jsonb</c>; the backend does not read its fields.</summary>
    public string Data { get; set; } = "{}";

    /// <summary>The place in the user's own order of the scope; ties follow the creation date.</summary>
    public int Position { get; set; }

    public static IOrderedQueryable<SavedView> InUserOrder(IQueryable<SavedView> views)
        => views.OrderBy(v => v.Position).ThenBy(v => v.CreatedAt).ThenBy(v => v.Id);
}
