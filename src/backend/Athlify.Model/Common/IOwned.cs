namespace Athlify.Model.Common;

/// <summary>A record that belongs to exactly one user.</summary>
public interface IOwned
{
    int UserId { get; set; }
}
