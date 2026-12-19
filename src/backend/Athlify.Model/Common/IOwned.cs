namespace Athlify.Model.Common;

/// <summary>
/// A record that belongs to exactly one user. The owner query filter hides other users' records and
/// <see cref="AthlifyDbContext"/> sets <see cref="UserId"/> when a new record is saved.
/// </summary>
public interface IOwned
{
    int UserId { get; set; }
}
