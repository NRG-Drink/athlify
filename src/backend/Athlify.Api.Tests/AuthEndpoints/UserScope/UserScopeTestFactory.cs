using Athlify.Model.Activities;
using Athlify.Model.Database;
using Athlify.Model.Users;

namespace Athlify.Api.Tests.AuthEndpoints.UserScope;

public class UserScopeTestFactory : AuthApiFactory
{
    public override string ContentRootPath => Path.Combine(RootPath, "UserScope");
    protected override Action<AthlifyDbContext> SeedDbFunc { get; set; } = db =>
    {
        var user1 = AddTestUser(db);
        var user2 = AddTestUser(db, "other", "other", UserRole.User);

        db.Activities.AddRange(
            new Activity { UserId = user1.Id, Description = "user1's activity", },
            new Activity { UserId = user2.Id, Description = "user2's activity", });
    };
}
