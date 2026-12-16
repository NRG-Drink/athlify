using GreenDonut.Data;

namespace Athlify.Api.Domain.Maintenance;

/// <summary>Sorts and pages the maintenance list in memory, because its order is calculated and not stored.</summary>
public sealed class MaintenancePaging(MaintenanceUrgencyComparer comparer, MaintenanceCursor cursor)
{
    public string CursorOf(MaintenanceUrgency urgency)
        => cursor.Encode(urgency);

    public MaintenancePage Cut(IEnumerable<MaintenanceUrgency> cycles, PagingArguments arguments)
    {
        var after = cursor.Decode(arguments.After, "after");
        var before = cursor.Decode(arguments.Before, "before");
        var items = cycles
            .Where(c => (after is null || comparer.Compare(c, after) > 0)
                && (before is null || comparer.Compare(c, before) < 0))
            .Order(comparer)
            .ToList();
        var hasNextPage = before is not null;
        var hasPreviousPage = after is not null;

        if (arguments.First is { } first && items.Count > first)
        {
            items = items.Take(first).ToList();
            hasNextPage = true;
        }

        if (arguments.Last is { } last && items.Count > last)
        {
            items = items.TakeLast(last).ToList();
            hasPreviousPage = true;
        }

        return new MaintenancePage(items, hasNextPage, hasPreviousPage);
    }
}
