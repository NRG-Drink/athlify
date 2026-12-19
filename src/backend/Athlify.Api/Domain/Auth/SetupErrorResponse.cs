namespace Athlify.Api.Domain.Auth;

public record SetupErrorResponse(IReadOnlyList<SetupError> Errors);
