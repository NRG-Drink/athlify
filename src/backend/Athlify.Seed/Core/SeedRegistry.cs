namespace Athlify.Seed.Core;

/// <summary>
/// Knows every seeder, orders them by their prerequisites and turns the names from the command line into an
/// ordered list. Adding an area is one class plus one registration.
/// </summary>
public sealed class SeedRegistry
{
    public const string AllAlias = "all";

    private readonly List<ISeeder> ordered;

    public SeedRegistry(IEnumerable<ISeeder> seeders)
    {
        var list = seeders.ToList();
        var duplicate = list.GroupBy(seeder => seeder.Name).FirstOrDefault(group => group.Count() > 1);
        if (duplicate is not null)
        {
            throw new InvalidOperationException($"The seeder '{duplicate.Key}' is registered twice.");
        }

        foreach (var missing in list.SelectMany(seeder => seeder.DependsOn).Where(name => list.All(seeder => seeder.Name != name)))
        {
            throw new InvalidOperationException($"A seeder depends on the unknown seeder '{missing}'.");
        }

        ordered = SortByDependencies(list);
    }

    /// <summary>Every seeder, prerequisites first.</summary>
    public IReadOnlyList<ISeeder> All => ordered;

    /// <summary>The names that a command accepts: the aliases, the profiles and the areas.</summary>
    public IReadOnlyList<string> KnownNames =>
    [
        AllAlias,
        .. ordered.Select(seeder => seeder.Profile).OfType<string>().Distinct(),
        .. ordered.Select(seeder => seeder.Name),
    ];

    /// <summary>The seeders for the names, prerequisites first, with the prerequisites of each area added when asked.</summary>
    public IReadOnlyList<ISeeder> Resolve(IReadOnlyCollection<string> names, bool includePrerequisites)
    {
        var selected = new HashSet<string>();
        foreach (var name in names.Count == 0 ? [AllAlias] : names)
        {
            var matches = Expand(name);
            if (matches.Count == 0)
            {
                throw new SeedException($"Unknown area '{name}'. Known areas: {string.Join(", ", KnownNames)}.");
            }

            foreach (var match in matches)
            {
                Add(match, selected, includePrerequisites);
            }
        }

        return ordered.Where(seeder => selected.Contains(seeder.Name)).ToList();
    }

    public string Describe(string name, SeedVolumes volumes)
    {
        var selected = Resolve([name], includePrerequisites: false);
        if (name == AllAlias)
        {
            return $"Every area outside a profile: {Names(selected)}.";
        }

        if (ordered.FirstOrDefault(candidate => candidate.Name == name) is not { } seeder)
        {
            return $"Profile with the areas {Names(selected)}.";
        }

        var prerequisites = Resolve([name], includePrerequisites: true).Where(other => other != seeder).ToList();
        var description = $"{name}: {seeder.Describe(volumes)}";
        return prerequisites.Count == 0 ? description : $"{description}\nNeeds: {Names(prerequisites)}.";
    }

    private static string Names(IEnumerable<ISeeder> seeders) => string.Join(", ", seeders.Select(seeder => seeder.Name));

    private List<ISeeder> Expand(string name) =>
        name == AllAlias
            ? ordered.Where(seeder => seeder.Profile is null).ToList()
            : ordered.Where(seeder => seeder.Name == name || seeder.Profile == name).ToList();

    private void Add(ISeeder seeder, HashSet<string> selected, bool includePrerequisites)
    {
        if (!selected.Add(seeder.Name) || !includePrerequisites)
        {
            return;
        }

        foreach (var dependency in seeder.DependsOn)
        {
            Add(ordered.Single(candidate => candidate.Name == dependency), selected, includePrerequisites);
        }
    }

    private static List<ISeeder> SortByDependencies(List<ISeeder> seeders)
    {
        var sorted = new List<ISeeder>();
        var visiting = new HashSet<string>();

        void Visit(ISeeder seeder)
        {
            if (sorted.Contains(seeder))
            {
                return;
            }

            if (!visiting.Add(seeder.Name))
            {
                throw new InvalidOperationException($"The seeder '{seeder.Name}' depends on itself through a cycle.");
            }

            foreach (var dependency in seeder.DependsOn)
            {
                Visit(seeders.Single(candidate => candidate.Name == dependency));
            }

            visiting.Remove(seeder.Name);
            sorted.Add(seeder);
        }

        seeders.ForEach(Visit);
        return sorted;
    }
}
