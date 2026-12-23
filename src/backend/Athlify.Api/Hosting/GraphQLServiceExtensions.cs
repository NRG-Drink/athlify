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

    private const int DefaultPageSize = 100;
    private const int MaxPageSize = 200;

    /// <summary>Raised from 1000: a filtered page of 200 activities costs about 6600.</summary>
    private const double MaxCost = 10_000_000;

    public static IServiceCollection AddAthlifyGraphQL(this IServiceCollection services)
    {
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
                options.DefaultPageSize = DefaultPageSize;
                options.MaxPageSize = MaxPageSize;
                options.IncludeTotalCount = true;
            })
            .ModifyCostOptions(options =>
            {
                options.MaxFieldCost = MaxCost;
                options.MaxTypeCost = MaxCost;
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
