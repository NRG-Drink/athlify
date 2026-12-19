namespace Athlify.Api.Tests.AuthEndpoints.PasswordChange;

public class PasswordChangeTestFactory : AuthApiFactory
{
    public override string ContentRootPath => Path.Combine(RootPath, "PasswordChange");
    protected override Action<Athlify.Model.Database.AthlifyDbContext> SeedDbFunc { get; set; } = db => AddTestUser(db, "test", "old-secret");
}
