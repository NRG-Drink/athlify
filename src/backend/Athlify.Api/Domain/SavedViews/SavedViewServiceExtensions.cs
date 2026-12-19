namespace Athlify.Api.Domain.SavedViews;

public static class SavedViewServiceExtensions
{
    public static IServiceCollection AddSavedViews(this IServiceCollection services)
        => services
            .AddSingleton<SavedViewValidation>()
            .AddSingleton<InitialSavedViews>()
            .AddScoped<SavedViewNode>()
            .AddScoped<SavedViewQuery>()
            .AddScoped<SavedViewMutation>();
}
