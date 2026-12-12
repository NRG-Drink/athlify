namespace Athlify.Seed.Core;

/// <summary>
/// One area of sample data. A seeder only reads and writes rows of the target user, because the database context
/// of <see cref="SeedContext"/> applies the owner filter for that user.
/// </summary>
public interface ISeeder
{
    /// <summary>The area name used on the command line, for example <c>body-stats</c>.</summary>
    string Name { get; }

    /// <summary>The areas that have to exist before this one is seeded.</summary>
    IReadOnlyCollection<string> DependsOn { get; }

    /// <summary>The profile the area belongs to; <c>null</c> for the default set that <c>all</c> selects.</summary>
    string? Profile { get; }

    string Describe(SeedVolumes volumes);

    /// <summary>Inserts the area and returns the number of inserted rows.</summary>
    Task<int> SeedAsync(SeedContext context, CancellationToken cancellationToken);

    /// <summary>Removes every row of the area that belongs to the target user and returns the number of removed rows.</summary>
    Task<int> ClearAsync(SeedContext context, CancellationToken cancellationToken);

    /// <summary>Counts the rows of the area that belong to the target user.</summary>
    Task<int> CountAsync(SeedContext context, CancellationToken cancellationToken);
}
