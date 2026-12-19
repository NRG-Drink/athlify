using Athlify.Model.Database;

namespace Athlify.Api.Tests.AuthEndpoints.HashUpgrade;

public class HashUpgradeTestFactory : AuthApiFactory
{
    public override string ContentRootPath => Path.Combine(RootPath, "HashUpgrade");

    protected override Action<AthlifyDbContext> SeedDbFunc { get; set; } = db =>
    {
        foreach (var username in new[] { "legacy", "wrong", "current", "stale", "broken", "sessions", "settings" })
        {
            AddTestUser(db, username, "secret");
        }
    };
}
