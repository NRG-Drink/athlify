using Athlify.Model.Database;
using Athlify.Model.Users;
using Athlify.Seed.Core;
using Athlify.Seed.Database;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Athlify.Model.Common;
using Athlify.Model.Database;
using Athlify.Model.Users;

namespace Athlify.Seed.Tests;

/// <summary>An empty SQLite database with the real model, shared by the contexts of several users.</summary>
public sealed class SeedTestDatabase : IAsyncDisposable, ISeedTargetProvider
{
    public static readonly DateOnly ReferenceDate = new(2026, 12, 6);

    private readonly string connectionString = $"Data Source=seed-tests-{Guid.NewGuid()};Mode=Memory;Cache=Shared";
    private readonly SqliteConnection keepAlive;
    private readonly List<AthlifyDbContext> contexts = [];

    public SeedTestDatabase()
    {
        keepAlive = new SqliteConnection(connectionString);
        keepAlive.Open();
        using var db = CreateDbContext(new TargetUser());
        db.Database.EnsureCreated();
    }

    public async Task<SeedTarget> OpenAsync(string connectionString, string username, CancellationToken cancellationToken)
    {
        var currentUser = new TargetUser();
        var db = CreateDbContext(currentUser);
        try
        {
            var userId = await db.Users
                .IgnoreQueryFilters()
                .Where(user => user.Username == username)
                .Select(user => (int?)user.Id)
                .SingleOrDefaultAsync(cancellationToken)
                ?? throw new SeedException($"There is no user '{username}'.");
            currentUser.UserId = userId;
            return new SeedTarget(db, userId);
        }
        catch
        {
            await db.DisposeAsync();
            throw;
        }
    }

    public async Task<SeedContext> AddUserAsync(string username, SeedSize size = SeedSize.Small, int seed = 1)
    {
        var currentUser = new TargetUser();
        var db = CreateDbContext(currentUser);
        contexts.Add(db);
        var user = new User { Username = username, FirstName = username, LastName = username };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        currentUser.UserId = user.Id;
        return new SeedContext(db, user.Id, seed, ReferenceDate, SeedVolumes.For(size));
    }

    public async ValueTask DisposeAsync()
    {
        foreach (var db in contexts)
        {
            await db.DisposeAsync();
        }

        await keepAlive.DisposeAsync();
    }

    private AthlifyDbContext CreateDbContext(TargetUser currentUser) =>
        new(new DbContextOptionsBuilder<AthlifyDbContext>().UseSqlite(connectionString).Options, currentUser);
}
