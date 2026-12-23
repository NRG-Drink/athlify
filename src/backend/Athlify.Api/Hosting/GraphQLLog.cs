namespace Athlify.Api.Hosting;

/// <summary>Log messages of the GraphQL execution.</summary>
public static partial class GraphQLLog
{
    [LoggerMessage(EventId = 4001, Level = LogLevel.Error, Message = "Unexpected error in GraphQL operation {Operation} at {Path}.")]
    public static partial void UnexpectedResolverError(this ILogger logger, Exception exception, string operation, string path);
}
