namespace Athlify.Api.Tests.AuthEndpoints.Expired;

public class ExpiredTestFactory : AuthApiFactory
{
    public override string ContentRootPath => Path.Combine(RootPath, "Expired");
}
