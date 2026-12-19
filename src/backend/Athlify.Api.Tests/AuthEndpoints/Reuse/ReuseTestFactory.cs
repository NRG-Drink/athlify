namespace Athlify.Api.Tests.AuthEndpoints.Reuse;

public class ReuseTestFactory : AuthApiFactory
{
    public override string ContentRootPath => Path.Combine(RootPath, "Reuse");
}
