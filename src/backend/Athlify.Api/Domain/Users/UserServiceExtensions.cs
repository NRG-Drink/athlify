namespace Athlify.Api.Domain.Users;

public static class UserServiceExtensions
{
    public static IServiceCollection AddUsers(this IServiceCollection services)
    {
        services
            .AddOptions<DevelopmentUserOptions>()
            .BindConfiguration(DevelopmentUserOptions.SectionName);

        return services
            .AddSingleton<AdminUsers>()
            .AddSingleton<UserAdminRules>()
            .AddSingleton<UpdateMeValidation>()
            .AddSingleton<UserAdminValidation>()
            .AddSingleton<UserDataDeletion>()
            .AddSingleton<NewUserSetup>()
            .AddScoped<DevelopmentUserProvisioner>()
            .AddScoped<UserQuery>()
            .AddScoped<UserNode>()
            .AddScoped<UserAdminQuery>()
            .AddScoped<UserMutation>()
            .AddScoped<UserAdminMutation>();
    }
}
