using Athlify.Model.SavedViews;
using Athlify.Model.Tags;
using System.Text.Json;

namespace Athlify.Api.Domain.SavedViews;

/// <summary>Client input for saving a <see cref="SavedView"/>.</summary>
public sealed record SavedViewInput
{
    public SavedViewScope Scope { get; set; }

    public string Name { get; set; } = string.Empty;

    /// <summary>The colour of a new view; a replaced view keeps its own.</summary>
    public TagColor? Color { get; set; }

    /// <summary>The version of the <see cref="Data"/> format.</summary>
    public int Version { get; set; }

    /// <summary>The view as a JSON object.</summary>
    public JsonElement Data { get; set; }
}
