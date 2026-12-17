using Microsoft.Extensions.Configuration;

namespace Athlify.Seed.Core;

/// <summary>Gives the seed tool's settings out of the configuration that <see cref="Program"/> loads.</summary>
public sealed class SeedRuntimeConfiguration(IConfiguration configuration) : ISeedRuntimeConfiguration
{
    private const string ConnectionName = "postgres-db";

    public const string ConnectionVariable = "ConnectionStrings__" + ConnectionName;

    private const string ConnectionsSection = "Seed:Connections";

    public string? ConnectionString => configuration.GetConnectionString(ConnectionName);

    public string? EnvironmentName => configuration["ASPNETCORE_ENVIRONMENT"] ?? configuration["DOTNET_ENVIRONMENT"];

    public IReadOnlyList<string> ConnectionNames => configuration
        .GetSection(ConnectionsSection)
        .GetChildren()
        .Select(connection => connection.Key)
        .ToArray();

    public string? DefaultConnectionName => configuration["Seed:DefaultConnection"];

    public string GetNamedConnection(string name)
    {
        var connectionString = configuration.GetSection(ConnectionsSection)[name];
        if (!string.IsNullOrWhiteSpace(connectionString))
        {
            return connectionString;
        }

        var known = ConnectionNames.Count == 0 ? "none" : string.Join(", ", ConnectionNames);
        throw new SeedException($"Unknown connection '{name}'. Connections in {Program.SettingsFile}: {known}.");
    }
}
