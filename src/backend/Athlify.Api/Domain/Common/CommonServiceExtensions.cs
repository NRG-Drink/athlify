namespace Athlify.Api.Domain.Common;

public static class CommonServiceExtensions
{
    public static IServiceCollection AddCommon(this IServiceCollection services)
        => services.AddSingleton<UserLists>();
}
