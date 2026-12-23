using Athlify.Model.Activities;

namespace Athlify.Api.Domain.Activities;

public static class ActivityServiceExtensions
{
    public static IServiceCollection AddActivities(this IServiceCollection services)
        => services
            .AddSingleton<ActivityValidation>()
            .AddSingleton<ActivityMerging>()
            .AddSingleton<ActivityTypeValidation>()
            .AddScoped<ActivityNode>()
            .AddScoped<ActivityMutation>()
            .AddScoped<ActivityQuery>()
            .AddScoped<ActivityTypeNode>()
            .AddScoped<ActivityTypeQuery>()
            .AddScoped<ActivityTypeMutation>()
            .AddScoped<ActivityMergeMutation>();
}
