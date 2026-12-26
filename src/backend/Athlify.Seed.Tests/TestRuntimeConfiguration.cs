using Athlify.Seed.Core;

namespace Athlify.Seed.Tests;

/// <summary>Seed tool settings that do not depend on the process environment or a settings file.</summary>
internal sealed class TestRuntimeConfiguration(
    string? connectionString,
    string? environmentName,
    string? defaultConnectionName = null) : ISeedRuntimeConfiguration
{
    public Dictionary<string, string> Connections { get; } = new(StringComparer.OrdinalIgnoreCase);
    public string? ConnectionString { get; } = connectionString;
    public string? EnvironmentName { get; } = environmentName;
    public string? DefaultConnectionName { get; } = defaultConnectionName;
    public IReadOnlyList<string> ConnectionNames => Connections.Keys.ToArray();

    public string GetNamedConnection(string name)
        => Connections.TryGetValue(name, out var connection)
            ? connection
            : throw new SeedException($"Unknown connection '{name}'.");
}
