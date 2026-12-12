using Microsoft.Extensions.Configuration;

namespace Athlify.Seed.Core;

/// <summary>Reads the seed tool's settings from process environment variables and the optional settings file.</summary>
public sealed class SeedRuntimeConfiguration(string settingsDirectory) : ISeedRuntimeConfiguration
{
    public const string ConnectionVariable = "ConnectionStrings__postgres-db";

    /// <summary>The optional, untracked file with named connections, next to the built tool.</summary>
    public const string SettingsFile = "seedsettings.json";

    private const string ConnectionsSection = "Seed:Connections";

    private IConfiguration? settings;

    public SeedRuntimeConfiguration()
        : this(AppContext.BaseDirectory)
    {
    }

    public string? ConnectionString => Environment.GetEnvironmentVariable(ConnectionVariable);

    public string? EnvironmentName => Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT")
        ?? Environment.GetEnvironmentVariable("DOTNET_ENVIRONMENT");

    public IReadOnlyList<string> ConnectionNames => Settings
        .GetSection(ConnectionsSection)
        .GetChildren()
        .Select(connection => connection.Key)
        .ToArray();

    public string? DefaultConnectionName => Settings["Seed:DefaultConnection"];

    private IConfiguration Settings => settings ??= Load();

    public string GetNamedConnection(string name)
    {
        var connectionString = Settings.GetSection(ConnectionsSection)[name];
        if (!string.IsNullOrWhiteSpace(connectionString))
        {
            return connectionString;
        }

        var known = ConnectionNames.Count == 0 ? "none" : string.Join(", ", ConnectionNames);
        throw new SeedException($"Unknown connection '{name}'. Connections in {SettingsFile}: {known}.");
    }

    private IConfiguration Load()
    {
        try
        {
            return new ConfigurationBuilder()
                .AddJsonFile(Path.Combine(settingsDirectory, SettingsFile), optional: true)
                .Build();
        }
        catch (Exception exception) when (exception is InvalidDataException or IOException or UnauthorizedAccessException)
        {
            throw new SeedException($"The file {SettingsFile} cannot be read. Check that it is valid JSON.");
        }
    }
}
