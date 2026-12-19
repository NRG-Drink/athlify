namespace Athlify.Api.Tests.AuthEndpoints.Misc;

/// <summary>A database that already has an Administrator.</summary>
public class InitializedInstanceFactory : AuthApiFactory
{
    public override string ContentRootPath => Path.Combine(RootPath, "Misc");
}
