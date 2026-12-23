namespace Athlify.Api.Domain.Gadgets;

public static class GadgetServiceExtensions
{
    public static IServiceCollection AddGadgets(this IServiceCollection services)
        => services
            .AddScoped<GadgetNode>()
            .AddScoped<GadgetQuery>()
            .AddScoped<GadgetCrud>()
            .AddScoped<GadgetMutation>();

}
