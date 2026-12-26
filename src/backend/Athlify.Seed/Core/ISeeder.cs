namespace Athlify.Seed.Core;

/// <summary>One area of sample data.</summary>
public interface ISeeder
{
    /// <summary>The area name used on the command line, for example <c>body-stats</c>.</summary>
    string Name { get; }

    /// <summary>The areas that have to exist before this one is seeded.</summary>
    IReadOnlyCollection<string> DependsOn { get; }

    /// <summary>The profile the area belongs to; <c>null</c> for the default set that <c>all</c> selects.</summary>
    string? Profile { get; }

    string Describe(SeedVolumes volumes);

    Task<int> SeedAsync(SeedContext context, CancellationToken cancellationToken);

    Task<int> ClearAsync(SeedContext context, CancellationToken cancellationToken);

    Task<int> CountAsync(SeedContext context, CancellationToken cancellationToken);
}
