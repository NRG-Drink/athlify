namespace Athlify.Api.Domain.Maintenance;

/// <summary>Orders by status, then the more advanced interval, then name and id; the most urgent comes first.</summary>
public sealed class MaintenanceUrgencyComparer : IComparer<MaintenanceUrgency>
{
    public int Compare(MaintenanceUrgency? x, MaintenanceUrgency? y)
    {
        ArgumentNullException.ThrowIfNull(x);
        ArgumentNullException.ThrowIfNull(y);

        var result = Rank(x.Status).CompareTo(Rank(y.Status));
        if (result == 0)
        {
            result = Nullable.Compare(y.WorstShare, x.WorstShare);
        }

        if (result == 0)
        {
            result = StringComparer.InvariantCultureIgnoreCase.Compare(x.Name, y.Name);
        }

        return result == 0 ? x.Id.CompareTo(y.Id) : result;
    }

    private int Rank(MaintenanceStatus status) => status switch
    {
        MaintenanceStatus.Due => 0,
        MaintenanceStatus.DueSoon => 1,
        MaintenanceStatus.Unknown => 2,
        MaintenanceStatus.Ok => 3,
        _ => 4,
    };
}
