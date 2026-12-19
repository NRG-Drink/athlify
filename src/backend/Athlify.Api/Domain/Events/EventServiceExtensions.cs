namespace Athlify.Api.Domain.Events;

public static class EventServiceExtensions
{
    public static IServiceCollection AddEvents(this IServiceCollection services)
        => services
            .AddSingleton<EventValidation>()
            .AddSingleton<EventTypeValidation>()
            .AddScoped<EventNode>()
            .AddScoped<EventQuery>()
            .AddScoped<EventMutation>()
            .AddScoped<EventTypeNode>()
            .AddScoped<EventTypeQuery>()
            .AddScoped<EventTypeMutation>();
}
