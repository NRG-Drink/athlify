namespace Athlify.Seed.Database;

/// <summary>Opens a database target for one username.</summary>
public interface ISeedTargetProvider
{
    Task<SeedTarget> OpenAsync(string connectionString, string username, CancellationToken cancellationToken);
}
