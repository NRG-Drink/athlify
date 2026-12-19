using Athlify.Model.Common;

namespace Athlify.Api.Domain.Common;

/// <summary>Error codes returned in <c>errors[].extensions.code</c>.</summary>
public static class DomainErrors
{
    public const string ValidationCode = DomainException.ValidationCode;
    public const string NotAuthenticatedCode = DomainException.NotAuthenticatedCode;
    public const string CurrentPasswordIncorrectCode = "CURRENT_PASSWORD_INCORRECT";
    public const string ForbiddenCode = "FORBIDDEN";
    public const string UsernameTakenCode = "USERNAME_TAKEN";
    public const string LastAdminCode = "LAST_ADMIN";
    public const string CannotChangeOwnRoleCode = "CANNOT_CHANGE_OWN_ROLE";
    public const string CannotDeleteSelfCode = "CANNOT_DELETE_SELF";
    public const string WahooNotConfiguredCode = "WAHOO_NOT_CONFIGURED";
    public const string WahooNotConnectedCode = "WAHOO_NOT_CONNECTED";
    public const string WahooStateInvalidCode = "WAHOO_STATE_INVALID";
    public const string WahooScopeMissingCode = "WAHOO_SCOPE_MISSING";
    public const string WahooAccountAlreadyLinkedCode = "WAHOO_ACCOUNT_ALREADY_LINKED";
    public const string WahooCredentialsMissingCode = "WAHOO_CREDENTIALS_MISSING";
    public const string WahooCredentialsRejectedCode = "WAHOO_CREDENTIALS_REJECTED";
    public const string WahooAlreadyConnectedCode = "WAHOO_ALREADY_CONNECTED";
    public const string WahooRateLimitedCode = "WAHOO_RATE_LIMITED";
    public const string WahooUnavailableCode = "WAHOO_UNAVAILABLE";
    public const string WahooAuthorizationRevokedCode = "WAHOO_AUTHORIZATION_REVOKED";
    public const string WahooSyncConflictCode = "WAHOO_SYNC_CONFLICT";

    public static GraphQLException Validation(string message)
        => new(ErrorBuilder.New().SetMessage(message).SetCode(ValidationCode).Build());

    public static GraphQLException CurrentPasswordIncorrect()
        => WithField("The current password is incorrect.", CurrentPasswordIncorrectCode, "currentPassword");

    public static GraphQLException Forbidden()
        => new(ErrorBuilder.New().SetMessage("Only administrators may do this.").SetCode(ForbiddenCode).Build());

    public static GraphQLException UsernameTaken()
        => WithField("This username is already taken.", UsernameTakenCode, "username");

    public static GraphQLException LastAdmin()
        => WithField("At least one administrator must remain.", LastAdminCode, "role");

    public static GraphQLException CannotChangeOwnRole()
        => WithField("You cannot change your own role.", CannotChangeOwnRoleCode, "role");

    public static GraphQLException CannotDeleteSelf()
        => new(ErrorBuilder.New()
            .SetMessage("You cannot delete your own account.")
            .SetCode(CannotDeleteSelfCode)
            .Build());

    public static GraphQLException NotAuthenticated()
        => new(ErrorBuilder.New().SetMessage("No user is signed in.").SetCode(NotAuthenticatedCode).Build());

    public static GraphQLException Wahoo(string code)
        => new(ErrorBuilder.New().SetMessage("The Wahoo connection failed.").SetCode(code).Build());

    private static GraphQLException WithField(string message, string code, string field)
        => new(ErrorBuilder.New().SetMessage(message).SetCode(code).SetExtension("field", field).Build());
}
