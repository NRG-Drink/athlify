using Athlify.Model.Database;

namespace Athlify.Api.Tests.AuthEndpoints.Misc;

/// <summary>A database without any user: a fresh installation.</summary>
public class FreshInstanceFactory : AuthApiFactory
{
    public override string ContentRootPath => Path.Combine(RootPath, "Misc");
    protected override Action<AthlifyDbContext> SeedDbFunc { get; set; } = _ => { };
}
