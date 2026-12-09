namespace Athlify.Seed.Core;

/// <summary>Provides the connection and environment settings used by the seed tool.</summary>
public interface ISeedRuntimeConfiguration
{
    /// <summary>The connection string from the environment variable.</summary>
    string? ConnectionString { get; }

    string? EnvironmentName { get; }

    /// <summary>The names of the connections in the settings file.</summary>
    IReadOnlyList<string> ConnectionNames { get; }

    /// <summary>The connection of the settings file to use when nothing else names one.</summary>
    string? DefaultConnectionName { get; }

    string GetNamedConnection(string name);

    string? ChooseConnectionName(string? requestedName) =>
        requestedName ?? (string.IsNullOrWhiteSpace(ConnectionString) ? DefaultConnectionName : null);
}
