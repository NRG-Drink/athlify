namespace Athlify.Seed.Core;

/// <summary>Provides the connection and environment settings used by the seed tool.</summary>
public interface ISeedRuntimeConfiguration
{
    string? ConnectionString { get; }
    string? EnvironmentName { get; }
}
