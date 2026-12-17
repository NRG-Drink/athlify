using Athlify.Api.Domain.Activities;
using Athlify.Api.Domain.Body;
using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.Events;
using Athlify.Api.Domain.Gadgets;
using Athlify.Api.Domain.Maintenance;
using Athlify.Api.Domain.SavedViews;
using Athlify.Api.Domain.Tags;
using Athlify.Api.Domain.Users;
using Athlify.Api.Domain.Bikes;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Athlify.Model.Activities;
using Athlify.Model.Tags;

namespace Athlify.Api.Domain;

public static class DomainServiceExtensions
{
    public static WebApplicationBuilder AddDomainServices(this WebApplicationBuilder builder)
    {
        builder.Services
            .AddOptions<VehiclePhotoOptions>()
            .Bind(builder.Configuration.GetSection(VehiclePhotoOptions.SectionName))
            .Validate(options => options.IsValid(), "VehiclePhotos: MaxFileSizeBytes must be greater than 0.")
            .ValidateOnStart();
        builder.Services
            .AddSingleton<ActivityValidation>()
            .AddSingleton<ActivityMerging>()
            .AddSingleton<BodyStatsValidation>()
            .AddSingleton<EventValidation>()
            .AddSingleton<EquipmentValidation>()
            .AddSingleton<PhotoUploadReader>()
            .AddSingleton<TagValidation>()
            .AddSingleton<SavedViewValidation>()
            .AddSingleton<InitialSavedViews>()
            .AddSingleton<InitialTagsAndTypes>()
            .AddSingleton<NewUserSetup>()
            .AddSingleton<UserLists>()
            .AddSingleton<ActivityTypeValidation>()
            .AddSingleton<EventTypeValidation>()
            .AddSingleton<MaintenanceCycleValidation>()
            .AddSingleton<MaintenanceDueCalculator>()
            .AddSingleton<EquipmentUsageQuery>()
            .AddSingleton<MaintenanceProgressQuery>()
            .AddSingleton<MaintenanceUrgencyComparer>()
            .AddSingleton<MaintenanceCursor>()
            .AddSingleton<MaintenancePaging>()
            .AddScoped<ActivityNode>()
            .AddScoped<ActivityMutation>()
            .AddScoped<ActivityQuery>()
            .AddScoped<ActivityTypeNode>()
            .AddScoped<ActivityTypeQuery>()
            .AddScoped<ActivityTypeMutation>()
            .AddScoped<InitialTagsAndTypesMutation>()
            .AddScoped<ActivityMergeMutation>()
            .AddScoped<BodyStatsNode>()
            .AddScoped<BodyStatsMutation>()
            .AddScoped<BodyStatsQuery>()
            .AddScoped<EventNode>()
            .AddScoped<EventQuery>()
            .AddScoped<EventMutation>()
            .AddScoped<EventTypeNode>()
            .AddScoped<EventTypeQuery>()
            .AddScoped<EventTypeMutation>()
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
            .AddScoped<MaintenanceCycleQuery>()
            .AddScoped<BikeNode>()
            .AddScoped<BikeQuery>()
            .AddScoped<BikeCrud>()
            .AddScoped<BikeMutation>();
        builder.Services.TryAddSingleton(TimeProvider.System);

        return builder;
    }
}
