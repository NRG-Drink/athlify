namespace Athlify.Api.Domain.Maintenance;

public static class MaintenanceServiceExtensions
{
    public static IServiceCollection AddMaintenance(this IServiceCollection services)
        => services
            .AddSingleton<MaintenanceCycleValidation>()
            .AddSingleton<MaintenanceDueCalculator>()
            .AddSingleton<MaintenanceProgressQuery>()
            .AddSingleton<MaintenanceUrgencyComparer>()
            .AddSingleton<MaintenanceCursor>()
            .AddSingleton<MaintenancePaging>()
            .AddScoped<MaintenanceCycleNode>()
            .AddScoped<MaintenanceCycleMutation>()
            .AddScoped<MaintenanceCycleQuery>();
}
