using Athlify.Model.Tags;

namespace Athlify.Api.Domain.Tags;

public static class TagServiceExtensions
{
    public static IServiceCollection AddTags(this IServiceCollection services)
        => services
            .AddSingleton<TagValidation>()
            .AddSingleton<InitialTagsAndTypes>()
            .AddScoped<InitialTagsAndTypesMutation>()
            .AddScoped<TagNode>()
            .AddScoped<TagQuery>()
            .AddScoped<TagMutation>();
}
