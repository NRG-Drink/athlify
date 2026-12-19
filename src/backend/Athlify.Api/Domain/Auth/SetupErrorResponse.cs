namespace Athlify.Api.Domain.Auth;

public sealed record SetupErrorResponse(IReadOnlyList<SetupError> Errors);
