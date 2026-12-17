namespace Athlify.Model.Common;

/// <summary>Where a record comes from; set by the server, never by the client.</summary>
public enum Source
{
    Manual,
    Wahoo,
    Merged,
}
