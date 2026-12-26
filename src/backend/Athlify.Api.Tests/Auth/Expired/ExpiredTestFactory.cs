namespace Athlify.Api.Tests.Auth.Expired;

public class ExpiredTestFactory : AuthApiFactory
{
    public override string ContentRootPath => Path.Combine(RootPath, "Expired");
}
