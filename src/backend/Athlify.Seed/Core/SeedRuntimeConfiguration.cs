namespace Athlify.Seed.Core;

/// <summary>Reads the seed tool's connection and environment settings from process environment variables.</summary>
public sealed class SeedRuntimeConfiguration : ISeedRuntimeConfiguration
{
    public const string ConnectionVariable = "ConnectionStrings__postgres-db";

    public string? ConnectionString => Environment.GetEnvironmentVariable(ConnectionVariable);

    public string? EnvironmentName => Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT")
        ?? Environment.GetEnvironmentVariable("DOTNET_ENVIRONMENT");
}
