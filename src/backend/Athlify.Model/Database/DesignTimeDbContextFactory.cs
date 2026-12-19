using Athlify.Model.Common;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace Athlify.Model.Database;

/// <summary>
/// Used by <c>dotnet ef</c> only. The connection string is never opened to create a migration; the
/// Aspire connection string exists only when the AppHost runs the API.
/// </summary>
public class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<AthlifyDbContext>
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
