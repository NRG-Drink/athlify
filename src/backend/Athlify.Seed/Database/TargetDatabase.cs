using Athlify.Model.Database;
using Athlify.Seed.Core;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Seed.Database;

/// <summary>Opens the PostgreSQL database and checks that it is ready: reachable, migrated and holding the target user.</summary>
public sealed class TargetDatabase : ISeedTargetProvider
{
    public async Task<SeedTarget> OpenAsync(string connectionString, string username, CancellationToken cancellationToken)
    {
        var currentUser = new TargetUser();
        var options = new DbContextOptionsBuilder<AthlifyDbContext>().UseNpgsql(connectionString).Options;
        var db = new AthlifyDbContext(options, currentUser);
        try
        {
            if (!await db.Database.CanConnectAsync(cancellationToken))
            {
                throw new SeedException("The database is not reachable. Check the host, the port and the credentials of the connection.");
            }

            var pending = (await db.Database.GetPendingMigrationsAsync(cancellationToken)).Count();
            if (pending > 0)
            {
                throw new SeedException(
                    $"The database has {pending} pending migrations. Start the API once so that it applies them, then run the tool again.");
            }

            var userId = await db.Users
                .IgnoreQueryFilters()
                .Where(user => user.Username == username)
                .Select(user => (int?)user.Id)
                .SingleOrDefaultAsync(cancellationToken)
                ?? throw new SeedException(
                    $"There is no user '{username}'. Create the user first (development users exist in the Development environment, a new installation needs the first-run setup) or pass --user.");

            currentUser.UserId = userId;
            return new SeedTarget(db, userId);
        }
        catch
        {
            await db.DisposeAsync();
            throw;
        }
    }
}
