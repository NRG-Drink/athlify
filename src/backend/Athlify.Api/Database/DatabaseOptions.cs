namespace Athlify.Api.Database;

/// <summary>Database startup settings (section <c>Database</c>).</summary>
public sealed class DatabaseOptions
{
    public const string SectionName = "Database";

    /// <summary>Applies pending migrations at startup; otherwise they are only reported.</summary>
    public bool AutoMigrate { get; init; } = true;
}
