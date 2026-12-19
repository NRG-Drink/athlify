using Athlify.Api.Domain.Activities;
using Athlify.Api.Domain.Auth;
using Athlify.Api.Domain.Bikes;
using Athlify.Api.Domain.Body;
using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.Equipment;
using Athlify.Api.Domain.Events;
using Athlify.Api.Domain.Gadgets;
using Athlify.Api.Domain.Images;
using Athlify.Api.Domain.Maintenance;
using Athlify.Api.Domain.SavedViews;
using Athlify.Api.Domain.Tags;
using Athlify.Api.Domain.Users;
using Athlify.Api.Domain.Wahoo;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace Athlify.Api.Domain;

public static class DomainServiceExtensions
{
    public static IServiceCollection AddDomainServices(this IServiceCollection services)
    {
        services
            .AddAuth()
            .AddUsers()
            .AddCommon()
            .AddEquipment()
            .AddImages()
            .AddActivities()
            .AddBikes()
            .AddBodyStats()
            .AddEvents()
            .AddGadgets()
            .AddMaintenance()
            .AddSavedViews()
            .AddTags()
            .AddWahoo()
            .TryAddSingleton(TimeProvider.System);

        return services;
    }

    public static WebApplication MapDomainEndpoints(this WebApplication app)
    {
        app.UseAuth();
        app.MapImageEndpoints();
        return app;
    }
}
