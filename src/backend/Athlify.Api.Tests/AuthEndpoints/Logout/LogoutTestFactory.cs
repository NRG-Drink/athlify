namespace Athlify.Api.Tests.AuthEndpoints.Logout;

public class LogoutTestFactory : AuthApiFactory
{
    public override string ContentRootPath => Path.Combine(RootPath, "Logout");
}
