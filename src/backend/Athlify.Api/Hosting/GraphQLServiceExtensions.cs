using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.Equipment;
using Athlify.Api.Domain.Events;
using Athlify.Api.Domain.Images;
using Athlify.Api.Domain.Maintenance;

namespace Athlify.Api.Hosting;

public static class GraphQLServiceExtensions
{
    /// <summary>Long enough for a first Wahoo synchronization.</summary>
    private static readonly TimeSpan ExecutionTimeout = TimeSpan.FromMinutes(2);

    public static IServiceCollection AddAthlifyGraphQL(this IServiceCollection services, IConfiguration configuration)
    {
        var section = configuration.GetSection(GraphQlOptions.SectionName);
        var limits = section.Get<GraphQlOptions>() ?? new GraphQlOptions();
        if (!limits.IsValid())
        {
            throw new InvalidOperationException(GraphQlOptions.InvalidMessage);
        }

        services
            .AddOptions<GraphQlOptions>()
            .BindConfiguration(GraphQlOptions.SectionName)
            .Validate(options => options.IsValid(), GraphQlOptions.InvalidMessage)
            .ValidateOnStart();

        services
            .AddGraphQLServer()
            .AddAuthorization()
            .AddAthlifyTypes()
            .AddErrorFilter<DomainExceptionErrorFilter>()
            .AddDiagnosticEventListener(schemaServices => new GraphQLErrorLogger(
                schemaServices.GetRootServiceProvider().GetRequiredService<ILogger<GraphQLErrorLogger>>()))
            .AddInstrumentation()
            .AddDataLoader<EquipmentTotalsDataLoader>()
            .AddDataLoader<EventEquipmentDataLoader>()
            .AddDataLoader<BikePhotoPresenceDataLoader>()
            .AddDataLoader<GadgetPhotoPresenceDataLoader>()
            .AddDataLoader<MaintenanceProgressDataLoader>()
            .AddGlobalObjectIdentification()
            .AddProjections()
            .AddFiltering()
            .AddSorting()
            .ModifyRequestOptions(options => options.ExecutionTimeout = ExecutionTimeout)
            .ModifyPagingOptions(options =>
            {
                options.DefaultPageSize = limits.DefaultPageSize;
                options.MaxPageSize = limits.MaxPageSize;
                options.IncludeTotalCount = true;
            })
            .ModifyCostOptions(options =>
            {
                options.MaxFieldCost = limits.MaxFieldCost;
                options.MaxTypeCost = limits.MaxTypeCost;
            });

        return services;
    }

    public static WebApplication MapAthlifyGraphQL(this WebApplication app)
    {
        var isDevelopment = app.Environment.IsDevelopment();
        var endpoint = app.MapGraphQL().WithOptions(options => options.Enable = isDevelopment);
        if (!isDevelopment)
        {
            endpoint.RequireAuthorization();
        }

        return app;
    }
}
