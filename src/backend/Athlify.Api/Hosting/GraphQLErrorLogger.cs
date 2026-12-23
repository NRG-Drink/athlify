using Athlify.Model.Common;
using HotChocolate.Execution;
using HotChocolate.Execution.Instrumentation;
using HotChocolate.Resolvers;

namespace Athlify.Api.Hosting;

/// <summary>Logs resolver errors that are not domain errors, which reach the client only as "Unexpected Execution Error".</summary>
public sealed class GraphQLErrorLogger(ILogger<GraphQLErrorLogger> logger) : ExecutionDiagnosticEventListener
{
    private const string AnonymousOperation = "(anonymous)";

    public override void ResolverError(IMiddlewareContext context, IError error)
        => LogIfUnexpected(error, context.Operation.Name, context.Path.ToString());

    public override void ResolverError(RequestContext context, ISelection selection, IError error)
        => LogIfUnexpected(error, context.GetOperation()?.Name, error.Path?.ToString() ?? selection.ResponseName);

    private void LogIfUnexpected(IError error, string? operation, string path)
    {
        if (error.Exception is { } exception and not (DomainException or GraphQLException))
        {
            logger.UnexpectedResolverError(exception, operation ?? AnonymousOperation, path);
        }
    }
}
