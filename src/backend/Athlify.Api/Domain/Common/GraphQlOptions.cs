namespace Athlify.Api.Domain.Common;

/// <summary>Paging and query cost limits of the GraphQL API. Environment variable prefix: <c>GraphQl__</c>.</summary>
public sealed class GraphQlOptions
{
    public const string SectionName = "GraphQl";

    /// <summary>Page size used when a query sends no <c>first</c>.</summary>
    public int DefaultPageSize { get; init; } = 100;

    /// <summary>Largest page a query may request.</summary>
    public int MaxPageSize { get; init; } = 200;

    /// <summary>Cost limit of one field.</summary>
    public double MaxFieldCost { get; init; } = 10_000_000;

    /// <summary>Cost limit of one type.</summary>
    public double MaxTypeCost { get; init; } = 10_000_000;

    public bool IsValid()
        => DefaultPageSize > 0 && MaxPageSize >= DefaultPageSize && MaxFieldCost > 0 && MaxTypeCost > 0;

    public const string InvalidMessage =
        "GraphQl: DefaultPageSize must be at least 1 and not exceed MaxPageSize, and MaxFieldCost and MaxTypeCost must be greater than 0.";
}
