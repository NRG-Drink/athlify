namespace Athlify.Api.Tests.Auth.Reuse;

public class ReuseTestFactory : AuthApiFactory
{
    public override string ContentRootPath => Path.Combine(RootPath, "Reuse");
}
