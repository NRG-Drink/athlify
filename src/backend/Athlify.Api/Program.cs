using Athlify.Api.Database;
using Athlify.Api.Domain;
using Athlify.Api.Domain.Auth;
using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.Gadgets;
using Athlify.Api.Domain.Events;
using Athlify.Api.Domain.Users;
using Athlify.Api.Domain.Bikes;
using Athlify.Api.Domain.Maintenance;
using Athlify.Api.Domain.Wahoo;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using Athlify.Model.Database;

/* Created using the following sources
 * YouTube: https://www.youtube.com/watch?v=YL07NyBXC7M
 * Docs: https://chillicream.com/docs/hotchocolate/v13/get-started
 */
public partial class Program
{
    private static async Task Main(string[] args)
    {
        var builder = WebApplication.CreateBuilder(args);

        builder.Services.AddDbContext<AthlifyDbContext>(e => ConfigurePostgresDb(e, builder.Configuration));
        builder.EnrichNpgsqlDbContext<AthlifyDbContext>();
        builder.Services.AddSingleton<DatabaseSchema>();

        var graphQlOptions = builder.Configuration.GetSection(GraphQlOptions.SectionName).Get<GraphQlOptions>()
            ?? new GraphQlOptions();
        if (!graphQlOptions.IsValid())
        {
            throw new InvalidOperationException(GraphQlOptions.InvalidMessage);
        }

        builder.Services
            .AddOptions<GraphQlOptions>()
            .Bind(builder.Configuration.GetSection(GraphQlOptions.SectionName))
            .Validate(options => options.IsValid(), GraphQlOptions.InvalidMessage)
            .ValidateOnStart();

        // GraphQL
        builder.Services
            .AddGraphQLServer()
            .AddAuthorization() // HotChocolate auth
            .AddAthlifyTypes()
            .AddErrorFilter<DomainExceptionErrorFilter>()
            .AddDataLoader<EquipmentTotalsDataLoader>()
            .AddDataLoader<EventEquipmentDataLoader>()
            .AddDataLoader<BikePhotoPresenceDataLoader>()
            .AddDataLoader<GadgetPhotoPresenceDataLoader>()
            .AddDataLoader<MaintenanceProgressDataLoader>()
            .AddGlobalObjectIdentification()
            .AddProjections()
            .AddFiltering()
            .AddSorting()
            // A first Wahoo synchronization reads the whole ride history page by page.
            .ModifyRequestOptions(options => options.ExecutionTimeout = TimeSpan.FromMinutes(2))
            .ModifyPagingOptions(options =>
            {
                options.DefaultPageSize = graphQlOptions.DefaultPageSize;
                options.MaxPageSize = graphQlOptions.MaxPageSize;
                options.IncludeTotalCount = true;
            })
            // The defaults (1000) target public APIs: a filtered page of 200 activities passed as a variable,
            // as Relay does, already costs about 6600. Pages are capped at 200 and every request is a user's own.
            .ModifyCostOptions(options =>
            {
                options.MaxFieldCost = graphQlOptions.MaxFieldCost;
                options.MaxTypeCost = graphQlOptions.MaxTypeCost;
            });

        // Allows the local Vite dev server to call the GraphQL endpoint during development.
        builder.Services.AddCors(options =>
        {
            options.AddPolicy("FrontendDev", policy =>
                policy
                    .AllowAnyOrigin()
                    .AllowAnyHeader()
                    .AllowAnyMethod());
        });

        builder.AddAuth();
        builder.AddUserManagement();
        builder.AddDomainServices();
        builder.AddWahoo();
        var app = builder.Build();
        app.UseSearchEngineBlocking();
        app.UseAuth();
        app.MapBikePhotoEndpoints();
        app.MapGadgetPhotoEndpoints();

        var autoMigrate = app.Configuration.GetValue<bool>("Database:AutoMigrate", true);
        if (autoMigrate)
        {
            await MigrateAndProvisionDevelopmentUserAsync(app);
        }

        await InitializeSetupStateAsync(app);

        if (!autoMigrate)
        {
            await ReportPendingMigrationsAsync(app);
        }

        // Only the local Vite dev server needs cross-origin access; other environments are same-origin.
        if (app.Environment.IsDevelopment())
        {
            app.UseCors("FrontendDev");
        }

        RegisterHealthEndpoints(app);

        app.UseDefaultFiles();
        app.UseStaticFiles();

        var graphqlBuilder = app
            .MapGraphQL()
            .WithOptions(e => e.Enable = app.Environment.IsDevelopment());
        if (!app.Environment.IsDevelopment())
        {
            graphqlBuilder.RequireAuthorization();
        }

        app.MapSpaFallback();

        app.RunWithGraphQLCommands(args);
    }

    private static void RegisterHealthEndpoints(WebApplication app)
    {
        app.MapGet("/health/live", () => Results.Ok(new { status = "healthy" }));
        app.MapGet("/health/ready", async (
            AthlifyDbContext db,
            DatabaseSchema schema,
            ILogger<Program> logger,
            CancellationToken cancellationToken) =>
        {
            try
            {
                return await db.Database.CanConnectAsync(cancellationToken)
                    && await schema.IsUpToDateAsync(db, cancellationToken)
                    ? Results.Ok(new { status = "ready" })
                    : Results.StatusCode(StatusCodes.Status503ServiceUnavailable);
            }
            catch (Exception exception) when (!cancellationToken.IsCancellationRequested)
            {
                logger.LogWarning(exception, "Readiness check could not read the database.");
                return Results.StatusCode(StatusCodes.Status503ServiceUnavailable);
            }
        });
    }

    public static void ConfigurePostgresDb(DbContextOptionsBuilder optionsBuilder, ConfigurationManager config)
    {
        var postgresConnectionString = config
            .GetConnectionString("postgres-db")
            ?? throw new InvalidOperationException("ConnectionStrings:postgres-db is required.");
        var postgresPassword = config.GetValue<string>("POSTGRES_PASSWORD");
        if (!string.IsNullOrEmpty(postgresPassword))
        {
            var connectionBuilder = new NpgsqlConnectionStringBuilder(postgresConnectionString)
            {
                Password = postgresPassword,
            };
            postgresConnectionString = connectionBuilder.ConnectionString;
        }

        optionsBuilder.UseNpgsql(postgresConnectionString);
    }

    private static async Task InitializeSetupStateAsync(WebApplication app)
    {
        await using var scope = app.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        await scope.ServiceProvider.GetRequiredService<SetupState>().InitializeAsync(db, CancellationToken.None);
    }

    private static async Task ReportPendingMigrationsAsync(WebApplication app)
    {
        await using var scope = app.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        await scope.ServiceProvider.GetRequiredService<DatabaseSchema>().ReportPendingMigrationsAsync(db, CancellationToken.None);
    }

    private static async Task MigrateAndProvisionDevelopmentUserAsync(WebApplication app)
    {
        await using var scope = app.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        if (db.Database.IsRelational())
        {
            await db.Database.MigrateAsync();
        }
        else
        {
            await db.Database.EnsureCreatedAsync();
        }

        if (!app.Environment.IsDevelopment())
        {
            return;
        }

        var developmentUserOptions = app.Configuration
            .GetSection(DevelopmentUserOptions.Section)
            .Get<DevelopmentUserOptions>()
            ?? new DevelopmentUserOptions();
        var provisioner = scope.ServiceProvider.GetRequiredService<DevelopmentUserProvisioner>();
        await provisioner.EnsureAsync(db, developmentUserOptions);
    }
}
