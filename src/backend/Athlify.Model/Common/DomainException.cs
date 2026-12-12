namespace Athlify.Model.Common;

/// <summary>A broken rule of the model. The API reports it as a GraphQL error with the same code and message.</summary>
public sealed class DomainException(string code, string message) : Exception(message)
{
    public const string ValidationCode = "VALIDATION_ERROR";
    public const string NotAuthenticatedCode = "NOT_AUTHENTICATED";

    /// <summary>The value of <c>errors[].extensions.code</c>.</summary>
    public string Code { get; } = code;

    public static DomainException Validation(string message) => new(ValidationCode, message);

    public static DomainException NotAuthenticated() => new(NotAuthenticatedCode, "No user is signed in.");
}
