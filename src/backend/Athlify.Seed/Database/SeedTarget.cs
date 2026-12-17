using Athlify.Model.Database;

namespace Athlify.Seed.Database;

/// <summary>An opened database and the user whose rows the tool reads and writes.</summary>
public sealed class SeedTarget(AthlifyDbContext db, int userId) : IAsyncDisposable
{
    public AthlifyDbContext Db { get; } = db;
    public int UserId { get; } = userId;

    public ValueTask DisposeAsync() => Db.DisposeAsync();
}
