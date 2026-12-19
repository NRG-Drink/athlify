using Athlify.Model.SavedViews;
using System.Text.Json;

namespace Athlify.Api.Domain.SavedViews;

/// <summary>Client input for saving a <see cref="SavedView"/>; an existing view with the same scope and name is replaced.</summary>
public record SavedViewInput
{
    public SavedViewScope Scope { get; set; }

    public string Name { get; set; } = string.Empty;

    /// <summary>The version of the <see cref="Data"/> format.</summary>
    public int Version { get; set; }

    /// <summary>The view as a JSON object.</summary>
    public JsonElement Data { get; set; }
}

/// <summary>Client input for replacing the payload, and optionally the name, of an existing <see cref="SavedView"/>.</summary>
public record SavedViewUpdateInput
{
    /// <summary>The new name; the view keeps its name when it is <c>null</c>.</summary>
    public string? Name { get; set; }

    /// <summary>The version of the <see cref="Data"/> format.</summary>
    public int Version { get; set; }

    /// <summary>The view as a JSON object.</summary>
    public JsonElement Data { get; set; }
}
