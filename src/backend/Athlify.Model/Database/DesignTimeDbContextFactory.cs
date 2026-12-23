using Athlify.Model.Common;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace Athlify.Model.Database;

/// <summary>Context factory for <c>dotnet ef</c>.</summary>
public sealed class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<AthlifyDbContext>
{
    public AthlifyDbContext CreateDbContext(string[] args)
    {
        var options = new DbContextOptionsBuilder<AthlifyDbContext>()
            .UseNpgsql("Host=localhost;Database=athlify_design_time")
            .Options;
        return new AthlifyDbContext(options, new NoCurrentUser());
    }

    private sealed class NoCurrentUser : ICurrentUser
    {
        public int? UserId => throw DomainException.NotAuthenticated();
    }
}
