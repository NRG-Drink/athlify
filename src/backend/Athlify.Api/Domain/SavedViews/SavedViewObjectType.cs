using Athlify.Model.SavedViews;
using System.Text.Json;

namespace Athlify.Api.Domain.SavedViews;

/// <summary>GraphQL shape of <see cref="SavedView"/>.</summary>
[ObjectType<SavedView>]
public static partial class SavedViewObjectType
{
    static partial void Configure(IObjectTypeDescriptor<SavedView> descriptor)
    {
        descriptor.ImplementsNode()
            .IdField(x => x.Id)
            .ResolveNodeWith(typeof(SavedViewNode).GetMethod(nameof(SavedViewNode.GetAsync))!);
        descriptor.Ignore(x => x.UserId);
        descriptor.Ignore(x => x.Position);
        descriptor.Field(x => x.Data)
            .Type<NonNullType<AnyType>>()
            .Resolve(context => JsonSerializer.Deserialize<JsonElement>(context.Parent<SavedView>().Data));
    }
}
