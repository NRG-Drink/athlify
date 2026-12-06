using Athlify.Api.Database;
using Athlify.Api.Domain.Activities;
using Athlify.Api.Domain.Body;
using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.Events;
using Athlify.Api.Domain.Gadgets;
using Athlify.Api.Domain.SavedViews;
using Athlify.Api.Domain.Tags;
using Athlify.Api.Domain.Vehicles;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace Athlify.Api.Domain;

public static class DomainServiceExtensions
{
    public static WebApplicationBuilder AddDomainServices(this WebApplicationBuilder builder)
    {
        builder.Services
            .AddSingleton<ActivityValidation>()
            .AddSingleton<ActivityMerging>()
            .AddSingleton<BodyStatsValidation>()
            .AddSingleton<EventValidation>()
            .AddSingleton<EquipmentValidation>()
            .AddSingleton<TagValidation>()
            .AddSingleton<SavedViewValidation>()
            .AddSingleton<InitialSavedViews>()
            .AddSingleton<MaintenanceCycleValidation>()
            .AddSingleton<MaintenanceDueCalculator>()
            .AddSingleton<EquipmentUsageQuery>()
            .AddSingleton<MaintenanceProgressQuery>()
            .AddScoped<ActivityNode>()
            .AddScoped<ActivityMutation>()
            .AddScoped<ActivityQuery>()
            .AddScoped<ActivityMergeMutation>()
            .AddScoped<BodyStatsNode>()
            .AddScoped<BodyStatsMutation>()
            .AddScoped<BodyStatsQuery>()
            .AddScoped<EventNode>()
            .AddScoped<EventQuery>()
            .AddScoped<EventMutation>()
            .AddScoped<GadgetNode>()
            .AddScoped<GadgetQuery>()
            .AddScoped<GadgetCrud>()
            .AddScoped<GadgetMutation>()
            .AddScoped<SavedViewNode>()
            .AddScoped<SavedViewQuery>()
            .AddScoped<SavedViewMutation>()
            .AddScoped<TagNode>()
            .AddScoped<TagQuery>()
            .AddScoped<TagMutation>()
            .AddScoped<MaintenanceCycleNode>()
            .AddScoped<MaintenanceCycleMutation>()
            .AddScoped<VehicleNode>()
            .AddScoped<VehicleQuery>()
            .AddScoped<VehicleCrud>()
            .AddScoped<VehicleMutation>();
        builder.Services.TryAddSingleton(TimeProvider.System);

        return builder;
    }
}
