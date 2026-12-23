using Athlify.Model.Common;
using HotChocolate.Execution;

namespace Athlify.Api.Domain.Common;

public sealed class DomainExceptionErrorFilter : IErrorFilter
{
    public IError OnError(IError error)
        => error.Exception is DomainException exception
            ? ErrorBuilder.FromError(error)
                .SetMessage(exception.Message)
                .SetCode(exception.Code)
                .SetException(null)
                .RemoveExtension("message")
                .RemoveExtension("stackTrace")
                .Build()
            : error;
}
