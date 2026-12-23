using Athlify.Api.Domain.Auth;
using Athlify.Api.Domain.Users;
using Athlify.Model.Database;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Npgsql;

namespace Athlify.Api.Database;

public static class DatabaseServiceExtensions
{
    /// <summary>Connection string name, shared with the Aspire AppHost.</summary>
    public const string ConnectionStringName = "postgres-db";

    /// <summary>Environment variable that Docker Compose shares with the PostgreSQL container.</summary>
    public const string PasswordVariable = "POSTGRES_PASSWORD";

    public static WebApplicationBuilder AddAthlifyDatabase(this WebApplicationBuilder builder)
    {
        builder.Services
            .AddOptions<DatabaseOptions>()
            .BindConfiguration(DatabaseOptions.SectionName);
        builder.Services.AddDbContext<AthlifyDbContext>(options => ConfigurePostgresDb(options, builder.Configuration));
        builder.EnrichNpgsqlDbContext<AthlifyDbContext>();
        builder.Services.AddSingleton<DatabaseSchema>();
        return builder;
    }

    public static void ConfigurePostgresDb(DbContextOptionsBuilder optionsBuilder, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString(ConnectionStringName)
            ?? throw new InvalidOperationException($"ConnectionStrings:{ConnectionStringName} is required.");
        var password = configuration[PasswordVariable];
        if (!string.IsNullOrEmpty(password))
        {
            connectionString = new NpgsqlConnectionStringBuilder(connectionString) { Password = password }.ConnectionString;
        }

        optionsBuilder.UseNpgsql(connectionString);
    }

    public static async Task InitializeDatabaseAsync(this WebApplication app)
    {
        await using var scope = app.Services.CreateAsyncScope();
        var services = scope.ServiceProvider;
        var db = services.GetRequiredService<AthlifyDbContext>();
        var options = services.GetRequiredService<IOptions<DatabaseOptions>>().Value;

        if (options.AutoMigrate)
        {
            await MigrateAsync(db);
            if (app.Environment.IsDevelopment())
            {
                var developmentUser = services.GetRequiredService<IOptions<DevelopmentUserOptions>>().Value;
                await services.GetRequiredService<DevelopmentUserProvisioner>().EnsureAsync(db, developmentUser);
            }
        }

        await services.GetRequiredService<SetupState>().InitializeAsync(db, CancellationToken.None);

        if (!options.AutoMigrate)
        {
            await services.GetRequiredService<DatabaseSchema>().ReportPendingMigrationsAsync(db, CancellationToken.None);
        }
    }

    private static async Task MigrateAsync(AthlifyDbContext db)
    {
        if (db.Database.IsRelational())
        {
            await db.Database.MigrateAsync();
        }
        else
        {
            await db.Database.EnsureCreatedAsync();
        }
    }
}
