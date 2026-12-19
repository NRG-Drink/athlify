using Microsoft.EntityFrameworkCore;

namespace Athlify.Model.Common;

public static class LinkExtensions
{
    public static async Task<List<T>> LoadAllAsync<T>(
        this IQueryable<T> source,
        IEnumerable<int> ids,
        string label,
        CancellationToken cancellationToken)
        where T : Entity
    {
        var distinct = ids.Distinct().ToList();
        if (distinct.Count == 0)
        {
            return [];
        }

        var found = await source.Where(e => distinct.Contains(e.Id)).ToListAsync(cancellationToken);
        return found.Count != distinct.Count ? throw DomainException.Validation($"{label} not found.") : found;
    }

    public static async Task<T?> LoadOptionalAsync<T>(
        this IQueryable<T> source,
        int? id,
        string label,
        CancellationToken cancellationToken)
        where T : Entity
        => id is null
            ? null
            : await source.FirstOrDefaultAsync(e => e.Id == id, cancellationToken)
            ?? throw DomainException.Validation($"{label} not found.");

    public static void ReplaceWith<T>(this ICollection<T> current, IReadOnlyCollection<T> desired)
        where T : Entity
    {
        var desiredIds = desired.Select(d => d.Id).ToHashSet();
        foreach (var removed in current.Where(c => !desiredIds.Contains(c.Id)).ToList())
        {
            current.Remove(removed);
        }

        var currentIds = current.Select(c => c.Id).ToHashSet();
        foreach (var added in desired.Where(d => !currentIds.Contains(d.Id)))
        {
            current.Add(added);
        }
    }
}
