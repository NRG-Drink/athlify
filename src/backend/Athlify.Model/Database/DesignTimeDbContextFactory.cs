using Athlify.Model.Common;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace Athlify.Model.Database;

/// <summary>Context factory for <c>dotnet ef</c>.</summary>
public sealed class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<AthlifyDbContext>
{
    private const string ConnectionStringVariable = "ConnectionStrings__postgres-db";
    private const string DefaultConnectionString = "Host=localhost;Database=athlify_design_time";

    public AthlifyDbContext CreateDbContext(string[] args)
    {
        var connectionString = Environment.GetEnvironmentVariable(ConnectionStringVariable);
        var options = new DbContextOptionsBuilder<AthlifyDbContext>()
            .UseNpgsql(string.IsNullOrWhiteSpace(connectionString) ? DefaultConnectionString : connectionString)
            .Options;
        return new AthlifyDbContext(options, new NoCurrentUser());
    }

    private sealed class NoCurrentUser : ICurrentUser
    {
        public int? UserId => throw DomainException.NotAuthenticated();
    }
}
